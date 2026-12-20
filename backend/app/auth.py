"""Clerk authentication: verify the session JWT sent by the React frontend.

The frontend sends `Authorization: Bearer <Clerk session token>`. We verify the
signature against Clerk's public keys (JWKS), then find or create the matching
row in the `users` table (just-in-time provisioning on first request).
"""
import jwt
from fastapi import Depends, Request
from jwt import PyJWKClient
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app import logger
from app.config import get_settings
from app.database import get_db
from app.errors import ApiError
from app.models import User

_jwk_client: PyJWKClient | None = None


def _get_jwk_client() -> PyJWKClient:
    global _jwk_client
    url = get_settings().clerk_jwks_url
    if not url:
        raise ApiError(500, "Authentication is not configured on the server (CLERK_JWKS_URL is missing).")
    if _jwk_client is None:
        _jwk_client = PyJWKClient(url, cache_keys=True)
    return _jwk_client


def verify_token(token: str) -> dict:
    s = get_settings()
    try:
        key = _get_jwk_client().get_signing_key_from_jwt(token).key
        return jwt.decode(
            token,
            key,
            algorithms=["RS256"],
            issuer=s.clerk_issuer or None,
            leeway=10,
            options={"verify_aud": False, "verify_iss": bool(s.clerk_issuer)},
        )
    except ApiError:
        raise
    except jwt.PyJWTError as err:
        raise ApiError(401, "Invalid or expired token. Please sign in again.") from err


def _bearer(request: Request) -> str | None:
    header = request.headers.get("authorization", "")
    if header.lower().startswith("bearer ") and header[7:].strip():
        return header[7:].strip()
    return None


def provision_user(db: Session, claims: dict) -> User:
    clerk_id = claims["sub"]
    user = db.scalar(select(User).where(User.clerk_id == clerk_id))
    if user:
        return user
    user = User(clerk_id=clerk_id, email=claims.get("email"), name=claims.get("name"))
    db.add(user)
    try:
        db.commit()
    except IntegrityError:  # two parallel first requests: someone else created it
        db.rollback()
        return db.scalar(select(User).where(User.clerk_id == clerk_id))  # type: ignore[return-value]
    logger.info("user provisioned", clerk_id=clerk_id)
    return user


def get_current_user(request: Request, db: Session = Depends(get_db)) -> User:
    """Required authentication: 401 if there is no valid token."""
    token = _bearer(request)
    if not token:
        raise ApiError(401, "Authentication required. Please sign in.")
    return provision_user(db, verify_token(token))


def get_optional_user(request: Request, db: Session = Depends(get_db)) -> User | None:
    """Optional authentication (e.g. generation): guests are allowed."""
    token = _bearer(request)
    if not token:
        return None
    try:
        return provision_user(db, verify_token(token))
    except ApiError as err:
        if err.status_code == 401:
            return None  # expired token on a public endpoint: treat as guest
        raise
