"""
Atomic, thread-safe and cross-process OS-locked JSON state I/O utilities for Pyrofuel Bot (WP-0 / Wave 3).

Provides:
- Global per-path re-entrant locks keyed by normalized absolute path (`get_file_lock`).
- True OS-level cross-process file locking (`fcntl.flock` on POSIX/Termux,
  `msvcrt.locking` on Windows) via sidecar `{path}.lock` files with per-thread
  re-entrancy tracking so same-thread nested calls never self-deadlock.
- Single-instance process lock helpers (`acquire_process_lock`, `release_process_lock`).
- Crash-safe atomic JSON writes (`atomic_write_json`) with:
  * unique per-call temp filenames (`pid + tid + uuid`)
  * strict RFC-8259 JSON serialization (`allow_nan=False`)
  * `f.flush()` + `os.fsync(f.fileno())`
  * `.bak` backup snapshot of the prior valid file before replacement
  * 3x retry on Windows `PermissionError` during `os.replace`
  * guaranteed orphaned `.tmp` cleanup and explicit error logging
- Corrupt-aware JSON reads (`read_json_safe`) that distinguish missing files from
  corrupt/unreadable files, recover from `.bak` without ever overwriting corrupt
  files, and raise `CorruptedStateError` when `strict_on_corrupt=True`.
"""
from __future__ import annotations

import contextlib
import copy
import errno
import json
import logging
import os
import threading
import time
import uuid
from typing import Any, Dict, Iterator, Optional, Tuple, Union

try:
    import fcntl  # type: ignore
except ImportError:
    fcntl = None  # type: ignore

try:
    import msvcrt  # type: ignore
except ImportError:
    msvcrt = None  # type: ignore

logger = logging.getLogger(__name__)

_REGISTRY_LOCK = threading.Lock()
_FILE_LOCKS: Dict[str, threading.RLock] = {}
_THREAD_OS_LOCKS = threading.local()

DEFAULT_OS_LOCK_TIMEOUT_SEC = 5.0


class CorruptedStateError(RuntimeError):
    """Raised when a critical state file and its .bak fallback are corrupt or unreadable."""


def _normalize_lock_key(path: str) -> str:
    return os.path.normcase(os.path.abspath(os.path.normpath(str(path))))


def _get_thread_os_lock_map() -> Dict[str, Dict[str, Any]]:
    lock_map = getattr(_THREAD_OS_LOCKS, "locks", None)
    if lock_map is None:
        lock_map = {}
        _THREAD_OS_LOCKS.locks = lock_map
    return lock_map


def _is_lock_contention_error(exc: BaseException) -> bool:
    if isinstance(exc, (BlockingIOError, PermissionError)):
        return True
    err_no = getattr(exc, "errno", None)
    return err_no in (
        errno.EACCES,
        errno.EAGAIN,
        getattr(errno, "EWOULDBLOCK", errno.EAGAIN),
        getattr(errno, "EDEADLK", -1),
        13,
        36,
    )


def _try_acquire_os_fd_lock(fd: int, exclusive: bool) -> bool:
    if fcntl is not None:
        flags = (fcntl.LOCK_EX if exclusive else fcntl.LOCK_SH) | fcntl.LOCK_NB
        try:
            fcntl.flock(fd, flags)
            return True
        except OSError as exc:
            if _is_lock_contention_error(exc):
                return False
            raise
    if msvcrt is not None:
        try:
            os.lseek(fd, 0, os.SEEK_SET)
            msvcrt.locking(fd, msvcrt.LK_NBLCK, 1)
            return True
        except OSError as exc:
            if _is_lock_contention_error(exc):
                return False
            raise
    return True


def _release_os_fd_lock(fd: int) -> None:
    if fcntl is not None:
        try:
            fcntl.flock(fd, fcntl.LOCK_UN)
        except OSError:
            pass
    elif msvcrt is not None:
        try:
            os.lseek(fd, 0, os.SEEK_SET)
            msvcrt.locking(fd, msvcrt.LK_UNLCK, 1)
        except OSError:
            pass


def _acquire_os_fd_lock_with_timeout(
    fd: int,
    lock_path: str,
    exclusive: bool,
    max_wait: float = DEFAULT_OS_LOCK_TIMEOUT_SEC,
) -> None:
    if _try_acquire_os_fd_lock(fd, exclusive=exclusive):
        return
    deadline = time.monotonic() + max(0.0, float(max_wait))
    while True:
        remaining = deadline - time.monotonic()
        if remaining <= 0.0:
            raise TimeoutError(
                f"Timed out after {max_wait:.2f}s waiting for OS lock on '{lock_path}'"
            )
        time.sleep(min(0.02, max(0.002, remaining)))
        if _try_acquire_os_fd_lock(fd, exclusive=exclusive):
            return


@contextlib.contextmanager
def _os_file_lock(
    target_path: str,
    *,
    exclusive: bool = True,
    max_wait: float = DEFAULT_OS_LOCK_TIMEOUT_SEC,
    create_if_missing: bool = True,
) -> Iterator[None]:
    """
    Acquire a cross-process OS lock on `{target_path}.lock` with per-thread re-entrancy tracking.
    """
    abs_target = os.path.abspath(str(target_path))
    key = _normalize_lock_key(abs_target)
    lock_path = f"{abs_target}.lock"
    lock_map = _get_thread_os_lock_map()

    existing = lock_map.get(key)
    if existing is not None:
        # Re-entrant acquisition within the same thread: never self-deadlock.
        if exclusive and existing["mode"] != "EX" and existing["fd"] is not None:
            _acquire_os_fd_lock_with_timeout(
                existing["fd"], lock_path, exclusive=True, max_wait=max_wait
            )
            existing["mode"] = "EX"
        existing["depth"] += 1
        try:
            yield
        finally:
            existing["depth"] -= 1
        return

    if not create_if_missing:
        parent = os.path.dirname(abs_target)
        bak_path = f"{abs_target}.bak"
        if (parent and not os.path.isdir(parent)) or (
            not os.path.exists(abs_target)
            and not os.path.exists(bak_path)
            and not os.path.exists(lock_path)
        ):
            yield
            return

    parent = os.path.dirname(lock_path)
    if parent:
        os.makedirs(parent, exist_ok=True)

    fd = os.open(lock_path, os.O_CREAT | os.O_RDWR, 0o666)
    acquired = False
    try:
        _acquire_os_fd_lock_with_timeout(
            fd, lock_path, exclusive=exclusive, max_wait=max_wait
        )
        acquired = True
        lock_map[key] = {
            "depth": 1,
            "fd": fd,
            "mode": "EX" if (exclusive or msvcrt is not None) else "SH",
        }
        yield
    finally:
        entry = lock_map.get(key)
        if entry is not None:
            entry["depth"] -= 1
            if entry["depth"] <= 0:
                lock_map.pop(key, None)
        if acquired:
            _release_os_fd_lock(fd)
        try:
            os.close(fd)
        except OSError:
            pass


def acquire_process_lock(lock_path: str) -> Optional[Any]:
    """
    Acquire a non-blocking exclusive OS lock on `lock_path` for single-instance bot protection.

    Writes current `os.getpid()` inside the lock file and returns the open file handle
    if acquired, or returns `None` immediately if another live process already holds it.
    """
    abs_lock = os.path.abspath(str(lock_path))
    parent = os.path.dirname(abs_lock)
    if parent:
        os.makedirs(parent, exist_ok=True)

    fd = os.open(abs_lock, os.O_CREAT | os.O_RDWR, 0o666)
    acquired = False
    try:
        acquired = _try_acquire_os_fd_lock(fd, exclusive=True)
        if not acquired:
            os.close(fd)
            return None

        os.lseek(fd, 0, os.SEEK_SET)
        os.ftruncate(fd, 0)
        os.write(fd, f"{os.getpid()}\n".encode("ascii"))
        try:
            os.fsync(fd)
        except OSError:
            pass
        os.lseek(fd, 0, os.SEEK_SET)

        handle = os.fdopen(fd, "r+b", buffering=0)
        handle.seek(0)
        return handle
    except Exception as exc:
        logger.warning("Failed to acquire process lock %s: %s", abs_lock, exc)
        if acquired:
            _release_os_fd_lock(fd)
        try:
            os.close(fd)
        except OSError:
            pass
        return None


def release_process_lock(handle: Any) -> None:
    """Safely unlock and close a handle returned by `acquire_process_lock`."""
    if handle is None:
        return
    try:
        try:
            fd = handle.fileno()
        except (ValueError, AttributeError, OSError):
            fd = None
        if fd is not None and fd >= 0:
            _release_os_fd_lock(fd)
    finally:
        try:
            handle.close()
        except Exception:
            pass


def get_file_lock(path: str) -> threading.RLock:
    """Return the shared re-entrant lock registered for normalized `path`."""
    key = _normalize_lock_key(path)
    with _REGISTRY_LOCK:
        lock = _FILE_LOCKS.get(key)
        if lock is None:
            lock = threading.RLock()
            _FILE_LOCKS[key] = lock
        return lock


def _unique_tmp_path(base_path: str) -> str:
    return f"{base_path}.tmp.{os.getpid()}.{threading.get_ident()}.{uuid.uuid4().hex[:12]}"


def _replace_with_retry(
    src: str,
    dst: str,
    max_attempts: int = 3,
    sleep_sec: float = 0.05,
) -> None:
    for attempt in range(max_attempts):
        try:
            os.replace(src, dst)
            return
        except PermissionError:
            if attempt >= max_attempts - 1:
                raise
            time.sleep(sleep_sec)


def _write_text_atomic_unlocked(target_path: str, text: str) -> None:
    tmp_path = _unique_tmp_path(target_path)
    try:
        with open(tmp_path, "w", encoding="utf-8") as f:
            f.write(text)
            f.flush()
            os.fsync(f.fileno())
        _replace_with_retry(tmp_path, target_path, max_attempts=3, sleep_sec=0.05)
    finally:
        if tmp_path and os.path.exists(tmp_path):
            try:
                os.remove(tmp_path)
            except OSError as rm_exc:
                logger.warning("Failed to remove orphaned temp file %s: %s", tmp_path, rm_exc)


def _backup_prior_valid_json(target_path: str) -> None:
    if not os.path.exists(target_path):
        return
    try:
        with open(target_path, "r", encoding="utf-8") as f:
            raw = f.read()
        if not raw.strip():
            logger.warning("Skipping .bak update: prior file %s is empty.", target_path)
            return
        json.loads(raw)
    except Exception as exc:
        logger.warning(
            "Skipping .bak update because prior file %s is not valid JSON (%s); preserving any existing .bak.",
            target_path,
            exc,
        )
        return

    bak_path = f"{target_path}.bak"
    try:
        _write_text_atomic_unlocked(bak_path, raw)
    except Exception as exc:
        logger.warning("Failed to write backup %s: %s", bak_path, exc)


def atomic_write_json(
    path: str,
    obj: Any,
    make_bak: bool = True,
    indent: int = 2,
    ensure_ascii: bool = False,
) -> bool:
    """
    Atomically write `obj` as UTF-8 JSON to `path`.

    Returns True on success, False on failure (after logging the error and cleaning
    up any temporary file).
    """
    target_path = os.path.abspath(str(path))
    lock = get_file_lock(target_path)
    with lock:
        payload_str = None
        for _ser_attempt in range(3):
            try:
                payload_str = json.dumps(
                    obj,
                    indent=indent,
                    ensure_ascii=ensure_ascii,
                    allow_nan=False,
                )
                break
            except RuntimeError as r_exc:
                # Concurrent dict mutation across threads — retry shallow snapshot safely
                if _ser_attempt == 2:
                    logger.error("atomic_write_json concurrent mutation failed for %s: %s", target_path, r_exc)
                    return False
                continue
            except (TypeError, ValueError) as exc:
                logger.error("atomic_write_json serialization failed for %s: %s", target_path, exc)
                return False
        if payload_str is None:
            return False
        try:
            parent = os.path.dirname(target_path)
            if parent:
                os.makedirs(parent, exist_ok=True)
            with _os_file_lock(
                target_path,
                exclusive=True,
                max_wait=DEFAULT_OS_LOCK_TIMEOUT_SEC,
                create_if_missing=True,
            ):
                if make_bak:
                    _backup_prior_valid_json(target_path)
                _write_text_atomic_unlocked(target_path, payload_str)
            return True
        except Exception as exc:
            logger.error("atomic_write_json failed for %s: %s", target_path, exc, exc_info=True)
            return False


def _load_json_file(
    file_path: str,
    expected_type: Optional[Union[type, Tuple[type, ...]]] = None,
) -> Any:
    with open(file_path, "r", encoding="utf-8") as f:
        data = json.load(f)
    if expected_type is not None and not isinstance(data, expected_type):
        raise ValueError(
            f"Unexpected JSON root type {type(data).__name__}; expected {expected_type}"
        )
    return data


def read_json_safe(
    path: str,
    default: Any = None,
    strict_on_corrupt: bool = False,
    expected_type: Optional[Union[type, Tuple[type, ...]]] = None,
) -> Any:
    """
    Safely read JSON from `path` under its per-file thread RLock and OS file lock.

    - If `path` does not exist (`FileNotFoundError`), returns `copy.deepcopy(default)`.
    - If `path` is corrupt/unreadable, NEVER overwrites `path` and tries `{path}.bak`.
    - If `.bak` also fails or is missing:
      * when `strict_on_corrupt=True`, raises `CorruptedStateError`
      * otherwise logs the error and returns `copy.deepcopy(default)`.
    """
    target_path = os.path.abspath(str(path))
    bak_path = f"{target_path}.bak"
    lock = get_file_lock(target_path)

    with lock:
        with _os_file_lock(
            target_path,
            exclusive=False,
            max_wait=DEFAULT_OS_LOCK_TIMEOUT_SEC,
            create_if_missing=False,
        ):
            try:
                return _load_json_file(target_path, expected_type=expected_type)
            except FileNotFoundError:
                return copy.deepcopy(default)
            except (json.JSONDecodeError, ValueError, UnicodeDecodeError, OSError) as primary_exc:
                logger.error(
                    "Corrupt or unreadable JSON state at %s (%s); attempting .bak fallback.",
                    target_path,
                    primary_exc,
                )
                try:
                    recovered = _load_json_file(bak_path, expected_type=expected_type)
                    logger.warning(
                        "Recovered valid state for %s from backup %s (corrupt primary left untouched).",
                        target_path,
                        bak_path,
                    )
                    return recovered
                except Exception as bak_exc:
                    logger.error(
                        "Backup fallback %s unavailable or invalid for %s (%s).",
                        bak_path,
                        target_path,
                        bak_exc,
                    )
                    if strict_on_corrupt:
                        raise CorruptedStateError(
                            f"State file '{target_path}' is corrupt/unreadable ({primary_exc}) "
                            f"and backup '{bak_path}' failed ({bak_exc})."
                        ) from primary_exc
                    return copy.deepcopy(default)
