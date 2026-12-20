"""Tiny structured (JSON) logger, the Python equivalent of src/lib/logger.ts."""
import json
import logging
import sys
from datetime import datetime, timezone

_logger = logging.getLogger("puzzled")
if not _logger.handlers:
    handler = logging.StreamHandler(sys.stdout)
    handler.setFormatter(logging.Formatter("%(message)s"))
    _logger.addHandler(handler)
    _logger.setLevel(logging.INFO)
    _logger.propagate = False


def _emit(level: str, message: str, **fields) -> None:
    record = {"time": datetime.now(timezone.utc).isoformat(), "level": level, "message": message, **fields}
    _logger.log(getattr(logging, level.upper()), json.dumps(record, default=str))


def info(message: str, **fields) -> None:
    _emit("info", message, **fields)


def warn(message: str, **fields) -> None:
    _emit("warning", message, **fields)


def error(message: str, **fields) -> None:
    _emit("error", message, **fields)
