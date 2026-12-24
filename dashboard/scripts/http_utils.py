"""Shared HTTP request utilities with timeout, rate-limit handling, and exponential backoff."""

from __future__ import annotations

import json
import time
import urllib.error
import urllib.request
from typing import Any, Callable, Dict, Optional


RETRYABLE_HTTP_CODES = {408, 429, 500, 502, 503, 504}


class FetchError(Exception):
    """Raised when an external profile API request fails after retries."""


def request_json_with_retry(
    url: str,
    *,
    method: str = "GET",
    payload: Optional[Dict[str, Any]] = None,
    headers: Optional[Dict[str, str]] = None,
    timeout: int = 15,
    max_retries: int = 3,
    backoff_base: float = 1.0,
    sleep_fn: Callable[[float], None] = time.sleep,
    opener: Callable[..., Any] = urllib.request.urlopen,
) -> Dict[str, Any]:
    """Execute an HTTP JSON request with timeout, 429/5xx retry, and exponential backoff."""
    req_headers: Dict[str, str] = {
        "User-Agent": "DSA-Progress-Dashboard/2.0",
        "Accept": "application/json",
    }
    if headers:
        req_headers.update(headers)

    data_bytes: Optional[bytes] = None
    if payload is not None:
        data_bytes = json.dumps(payload).encode("utf-8")
        req_headers.setdefault("Content-Type", "application/json")

    req = urllib.request.Request(
        url,
        data=data_bytes,
        headers=req_headers,
        method=method,
    )

    last_error: Optional[Exception] = None
    for attempt in range(max_retries):
        try:
            with opener(req, timeout=timeout) as resp:
                status_code = getattr(resp, "status", 200)
                if status_code in RETRYABLE_HTTP_CODES:
                    raise urllib.error.HTTPError(url, status_code, f"HTTP {status_code}", {}, None)
                raw_text = resp.read().decode("utf-8")
                parsed = json.loads(raw_text)
                if not isinstance(parsed, dict):
                    raise FetchError(f"Expected JSON object from {url}, got {type(parsed).__name__}")
                return parsed
        except urllib.error.HTTPError as exc:
            last_error = exc
            if exc.code not in RETRYABLE_HTTP_CODES or attempt == max_retries - 1:
                raise FetchError(f"HTTP {exc.code} from {url}: {exc.reason}") from exc
            retry_after = None
            if exc.headers:
                ra_val = exc.headers.get("Retry-After")
                if ra_val and str(ra_val).isdigit():
                    retry_after = float(ra_val)
            delay = retry_after if retry_after is not None else backoff_base * (2**attempt)
            sleep_fn(delay)
        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError, OSError, ValueError) as exc:
            last_error = exc
            if attempt == max_retries - 1:
                raise FetchError(f"Request to {url} failed: {exc}") from exc
            sleep_fn(backoff_base * (2**attempt))

    raise FetchError(f"Request to {url} failed: {last_error}")
