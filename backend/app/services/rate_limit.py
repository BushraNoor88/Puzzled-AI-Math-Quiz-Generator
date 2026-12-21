"""Fixed-window in-memory rate limiter, used as a FastAPI dependency.

Good enough for one server instance / a demo. For several instances replace the
dict with Redis; the dependency signature can stay the same.
"""
import time
from threading import Lock

from fastapi import Request

from app.config import get_settings
from app.errors import ApiError


class RateLimiter:
    def __init__(self) -> None:
        self._buckets: dict[str, tuple[int, float]] = {}
        self._lock = Lock()

    def check(self, key: str, limit: int, window_s: int) -> tuple[bool, int]:
        now = time.monotonic()
        with self._lock:
            count, reset_at = self._buckets.get(key, (0, 0.0))
            if now > reset_at:
                self._buckets[key] = (1, now + window_s)
                return True, 0
            if count >= limit:
                return False, int(reset_at - now) + 1
            self._buckets[key] = (count + 1, reset_at)
            return True, 0

    def reset(self) -> None:
        with self._lock:
            self._buckets.clear()


limiter = RateLimiter()


def client_key(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "anonymous"


def generate_rate_limit(request: Request) -> None:
    s = get_settings()
    allowed, retry_after = limiter.check(f"generate:{client_key(request)}", s.generate_rate_limit, s.generate_rate_window_seconds)
    if not allowed:
        raise ApiError(
            429,
            "Too many requests. Please wait a moment before generating another quiz.",
            headers={"Retry-After": str(retry_after)},
        )


def attempt_rate_limit(request: Request) -> None:
    """Limits quiz submissions per IP (students are anonymous, so the IP is the key)."""
    s = get_settings()
    allowed, retry_after = limiter.check(f"attempt:{client_key(request)}", s.attempt_rate_limit, s.attempt_rate_window_seconds)
    if not allowed:
        raise ApiError(429, "Too many submissions. Please wait a moment and try again.", headers={"Retry-After": str(retry_after)})
