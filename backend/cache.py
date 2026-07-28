"""Disk-backed cache + daily usage counter for the api-football proxy.

api-football's free tier caps us at 100 requests/day, so every proxied call
must be cached (see football_api.py) and every *actual* outbound call must be
counted so we can refuse new calls gracefully once the cap is hit (falling
back to stale cache instead of erroring, when we have something to fall
back to). State is persisted to backend/.cache/*.json so it survives
uvicorn restarts.
"""
import json
import threading
import time
from datetime import date
from pathlib import Path

CACHE_DIR = Path(__file__).resolve().parent / ".cache"
CACHE_DIR.mkdir(exist_ok=True)
CACHE_FILE = CACHE_DIR / "api_cache.json"
USAGE_FILE = CACHE_DIR / "api_usage.json"

DAILY_LIMIT = 100

_lock = threading.Lock()


def _load(path: Path, default):
    if path.exists():
        try:
            return json.loads(path.read_text(encoding="utf-8"))
        except (json.JSONDecodeError, OSError):
            return default
    return default


def _save(path: Path, data) -> None:
    path.write_text(json.dumps(data), encoding="utf-8")


def get_fresh(key: str):
    """Return cached data for key if present and not expired, else None."""
    with _lock:
        cache = _load(CACHE_FILE, {})
        entry = cache.get(key)
        if entry and entry["expires"] > time.time():
            return entry["data"]
        return None


def get_stale(key: str):
    """Return cached data for key regardless of expiry (fallback when the
    daily quota is exhausted), or None if we've never cached it."""
    with _lock:
        cache = _load(CACHE_FILE, {})
        entry = cache.get(key)
        return entry["data"] if entry else None


def set(key: str, value, ttl_seconds: float) -> None:
    with _lock:
        cache = _load(CACHE_FILE, {})
        cache[key] = {"data": value, "expires": time.time() + ttl_seconds}
        _save(CACHE_FILE, cache)


def usage_today() -> int:
    today = date.today().isoformat()
    with _lock:
        usage = _load(USAGE_FILE, {})
        return usage.get(today, 0)


def try_reserve_call() -> bool:
    """Atomically record one outbound api-football call if under the daily
    cap. Returns True if the call is allowed to proceed, False if the cap
    has been reached today."""
    today = date.today().isoformat()
    with _lock:
        usage = _load(USAGE_FILE, {})
        count = usage.get(today, 0)
        if count >= DAILY_LIMIT:
            return False
        # Keep only today's counter around; old days are noise.
        _save(USAGE_FILE, {today: count + 1})
        return True


def usage_status() -> dict:
    used = usage_today()
    return {"used": used, "limit": DAILY_LIMIT, "remaining": max(0, DAILY_LIMIT - used)}
