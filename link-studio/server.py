#!/usr/bin/env python3
"""
SPURFRAME Link Studio — Local-only desktop media inspector & downloader.
Bound strictly to 127.0.0.1 and powered by yt-dlp + ffmpeg.
Excluded from static public deployments.
"""

from __future__ import annotations

import argparse
import ipaddress
import json
import mimetypes
import os
import re
import shutil
import socket
import threading
import time
import urllib.parse
import uuid
import webbrowser
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any

try:
    import yt_dlp
except ImportError:  # pragma: no cover - verified in healthcheck
    yt_dlp = None

try:
    import imageio_ffmpeg
except ImportError:  # pragma: no cover
    imageio_ffmpeg = None


APP_DIR = Path(__file__).resolve().parent
DOWNLOADS_DIR = APP_DIR / "downloads"
DOWNLOADS_DIR.mkdir(parents=True, exist_ok=True)
COOKIES_DIR = APP_DIR / "cookies"
COOKIES_DIR.mkdir(parents=True, exist_ok=True)

KNOWN_BROWSERS = {"chrome", "firefox", "edge", "safari", "brave", "opera", "vivaldi", "chromium", "whale"}

QUALITY_TIERS = [
    {"id": "480", "label": "480p SD", "height": 480},
    {"id": "720", "label": "720p HD", "height": 720},
    {"id": "1080", "label": "1080p Full HD", "height": 1080},
    {"id": "1440", "label": "1440p QHD", "height": 1440},
    {"id": "2160", "label": "4K UHD", "height": 2160},
]

MAX_URL_LENGTH = 2048
ALLOWED_SCHEMES = {"http", "https"}

JOBS_LOCK = threading.Lock()
JOBS: dict[str, dict[str, Any]] = {}


def get_ffmpeg_path() -> str | None:
    if imageio_ffmpeg is not None:
        try:
            exe = imageio_ffmpeg.get_ffmpeg_exe()
            if exe and os.path.exists(exe):
                return exe
        except Exception:
            pass
    return shutil.which("ffmpeg")


def resolve_js_runtimes() -> dict[str, dict[str, str]]:
    """Return available JS runtimes (deno/node/bun/quickjs) for yt-dlp extractors."""
    runtimes: dict[str, dict[str, str]] = {}
    for runtime in ("deno", "node", "bun", "quickjs"):
        exe = shutil.which(runtime)
        if exe:
            runtimes[runtime] = {"path": exe}
            break
    return runtimes


def is_allowed_origin(origin: str) -> bool:
    """Allow loopback HTTP(S) origins and trusted HTTPS frontends (needed for Private Network Access)."""
    clean = (origin or "").strip()
    if not clean:
        return False
    if re.match(r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$", clean, re.IGNORECASE):
        return True
    return bool(re.match(r"^https://[A-Za-z0-9._-]+(:\d+)?$", clean))


def is_private_host(hostname: str) -> bool:
    host = hostname.strip().lower()
    if host in {"localhost", "127.0.0.1", "::1", "0.0.0.0"} or host.endswith(".local"):
        return True
    try:
        ip = ipaddress.ip_address(host.strip("[]"))
        return ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved or ip.is_multicast
    except ValueError:
        pass

    try:
        resolved = socket.getaddrinfo(host, None)
        for entry in resolved:
            addr = entry[4][0].split("%")[0]
            ip = ipaddress.ip_address(addr)
            if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved:
                return True
    except OSError:
        # Leave DNS failures for yt-dlp to report cleanly with context.
        return False
    return False


def validate_media_url(raw_url: str) -> str:
    url = (raw_url or "").strip()
    if not url:
        raise ValueError("Paste a video URL to inspect.")
    if len(url) > MAX_URL_LENGTH:
        raise ValueError("URL exceeds maximum allowed length.")
    parsed = urllib.parse.urlparse(url)
    if parsed.scheme.lower() not in ALLOWED_SCHEMES:
        raise ValueError("Only http:// and https:// URLs are supported.")
    if not parsed.hostname:
        raise ValueError("URL must include a valid domain name.")
    if is_private_host(parsed.hostname):
        raise ValueError("Local or private network URLs cannot be inspected.")
    return url


def detect_platform(url: str, extractor_key: str | None = None) -> str:
    ext = (extractor_key or "").lower()
    host = (urllib.parse.urlparse(url).hostname or "").lower()

    mapping = [
        (("facebook", "fb.watch", "fb.com"), "Facebook"),
        (("reddit", "redd.it", "v.redd.it"), "Reddit"),
        (("tiktok",), "TikTok"),
        (("youtube", "youtu.be"), "YouTube"),
        (("instagram", "instagr.am"), "Instagram"),
        (("twitter", "x.com", "twimg"), "X / Twitter"),
        (("vimeo",), "Vimeo"),
        (("twitch",), "Twitch"),
        (("dailymotion", "dai.ly"), "DailyMotion"),
    ]
    for tokens, label in mapping:
        if any(tok in ext or tok in host for tok in tokens):
            return label

    if extractor_key and extractor_key.lower() != "generic":
        return extractor_key
    clean_host = re.sub(r"^www\.", "", host)
    return clean_host or "Web Source"


def sanitize_filename(name: str, fallback: str = "spurframe-video") -> str:
    cleaned = re.sub(r'[<>:"/\\|?*\x00-\x1f]+', "_", name).strip(". ")
    return (cleaned[:90] if cleaned else fallback)


def format_duration(seconds: Any) -> str:
    if not isinstance(seconds, (int, float)) or seconds <= 0:
        return "Unknown"
    total = int(round(seconds))
    hrs, rem = divmod(total, 3600)
    mins, secs = divmod(rem, 60)
    if hrs:
        return f"{hrs}:{mins:02d}:{secs:02d}"
    return f"{mins}:{secs:02d}"


def build_quality_tiers(formats: list[dict[str, Any]]) -> tuple[int, list[dict[str, Any]]]:
    video_heights: list[int] = []
    size_by_height: dict[int, int] = {}

    for fmt in formats or []:
        h = fmt.get("height")
        vcodec = fmt.get("vcodec")
        if isinstance(h, (int, float)) and h > 0 and vcodec != "none":
            height_int = int(h)
            video_heights.append(height_int)
            sz = fmt.get("filesize") or fmt.get("filesize_approx")
            if isinstance(sz, (int, float)) and sz > 0:
                prev = size_by_height.get(height_int, 0)
                if sz > prev:
                    size_by_height[height_int] = int(sz)

    max_height = max(video_heights) if video_heights else 0
    tiers: list[dict[str, Any]] = []

    for tier in QUALITY_TIERS:
        target_h = tier["height"]
        matching = [h for h in video_heights if h >= int(target_h * 0.85)] if max_height else []
        available = bool(matching) if video_heights else True
        closest_h = max([h for h in video_heights if h <= target_h], default=max_height) if video_heights else target_h
        approx_bytes = size_by_height.get(closest_h)
        tiers.append(
            {
                "id": tier["id"],
                "label": tier["label"],
                "height": target_h,
                "available": available,
                "approxSizeMb": round(approx_bytes / (1024 * 1024), 1) if approx_bytes else None,
            }
        )

    tiers.append(
        {
            "id": "audio",
            "label": "Audio MP3",
            "height": 0,
            "available": True,
            "approxSizeMb": None,
        }
    )
    return max_height, tiers


def resolve_cookie_args(payload: dict[str, Any]) -> tuple[dict[str, Any], str | None]:
    """Translate cookie preferences into yt-dlp options.

    Supported payload keys:
      cookieMode: "none" | "browser" | "file"
      cookieBrowser: "chrome" | "firefox" | ... (yt-dlp browser names)
      cookieProfile: optional keyring/profile suffix, e.g. "chrome:Profile 1"
      cookieFileText: raw Netscape cookies.txt content (saved server-side)
    Returns (ydl_opts_additions, note) where note explains what was applied.
    """
    mode = str(payload.get("cookieMode") or "none").strip().lower()
    if mode in {"", "none", "off"}:
        return {}, None

    if mode == "browser":
        browser = str(payload.get("cookieBrowser") or "chrome").strip().lower()
        if browser not in KNOWN_BROWSERS:
            raise ValueError(f"Unsupported browser for cookie extraction: {browser}")
        profile = str(payload.get("cookieProfile") or "").strip()
        source = f"{browser}:{profile}" if profile else browser
        return {"cookiefile": None, "cookiesfrombrowser": (browser, None, None, None) if not profile else _parse_browser_spec(source)}, (
            f"Using cookies from {source} (read-only)."
        )

    if mode == "file":
        text = str(payload.get("cookieFileText") or "")
        if not text.strip():
            raise ValueError("Paste your Netscape-format cookies.txt content or choose browser extraction.")
        token = uuid.uuid4().hex[:12]
        cookie_path = COOKIES_DIR / f"cookies-{token}.txt"
        cookie_path.write_text(text, encoding="utf-8")
        return {"cookiesfrombrowser": None, "cookiefile": str(cookie_path)}, (
            "Using an uploaded cookies.txt session (kept on this machine only)."
        )

    raise ValueError(f"Unknown cookie mode: {mode}")


def _parse_browser_spec(source: str) -> tuple[str, Any, Any, Any]:
    """Parse 'browser:keyring:profile:container' into yt-dlp's 4-tuple."""
    parts = source.split(":")
    browser = parts[0].strip().lower()
    keyring = parts[1].strip() if len(parts) > 1 and parts[1].strip() else None
    profile = parts[2].strip() if len(parts) > 2 and parts[2].strip() else None
    container = parts[3].strip() if len(parts) > 3 and parts[3].strip() else None
    return (browser, keyring, profile, container)


def apply_cookies(ydl_opts: dict[str, Any], cookie_args: dict[str, Any]) -> None:
    for key, value in cookie_args.items():
        if value is not None:
            ydl_opts[key] = value


def inspect_media(url: str, cookie_args: dict[str, Any] | None = None) -> dict[str, Any]:
    if yt_dlp is None:
        raise RuntimeError("yt-dlp Python package is not installed.")
    valid_url = validate_media_url(url)

    ydl_opts: dict[str, Any] = {
        "quiet": True,
        "no_warnings": True,
        "noplaylist": True,
        "extract_flat": False,
        "socket_timeout": 20,
    }
    js_rt = resolve_js_runtimes()
    if js_rt:
        ydl_opts["js_runtimes"] = js_rt
    if cookie_args:
        apply_cookies(ydl_opts, cookie_args)
    with yt_dlp.YoutubeDL(ydl_opts) as ydl:
        info = ydl.extract_info(valid_url, download=False)

    if not isinstance(info, dict):
        raise RuntimeError("Could not extract video metadata for this URL.")

    if "entries" in info and isinstance(info["entries"], list) and info["entries"]:
        first = next((e for e in info["entries"] if isinstance(e, dict)), None)
        if first:
            info = first

    formats = info.get("formats") or []
    max_height, tiers = build_quality_tiers(formats)

    return {
        "url": valid_url,
        "title": info.get("title") or "Untitled media",
        "uploader": info.get("uploader") or info.get("channel") or "Unknown creator",
        "platform": detect_platform(valid_url, info.get("extractor_key") or info.get("extractor")),
        "durationText": format_duration(info.get("duration")),
        "maxHeight": max_height,
        "hasFfmpeg": bool(get_ffmpeg_path()),
        "tiers": tiers,
    }


def start_download_job(url: str, quality_id: str, cookie_args: dict[str, Any] | None = None) -> dict[str, Any]:
    if yt_dlp is None:
        raise RuntimeError("yt-dlp Python package is not installed.")
    valid_url = validate_media_url(url)
    valid_ids = {t["id"] for t in QUALITY_TIERS} | {"audio"}
    if quality_id not in valid_ids:
        raise ValueError(f"Unsupported quality option: {quality_id}")

    job_id = uuid.uuid4().hex[:12]
    job = {
        "jobId": job_id,
        "url": valid_url,
        "qualityId": quality_id,
        "status": "queued",
        "percent": 0.0,
        "speed": "",
        "eta": "",
        "filename": None,
        "filePath": None,
        "error": None,
        "createdAt": time.time(),
    }
    with JOBS_LOCK:
        JOBS[job_id] = job

    worker = threading.Thread(
        target=_run_download_worker,
        args=(job_id, valid_url, quality_id, cookie_args or {}),
        daemon=True,
    )
    worker.start()
    return dict(job)


def _update_job(job_id: str, **updates: Any) -> None:
    with JOBS_LOCK:
        if job_id in JOBS:
            JOBS[job_id].update(updates)


def _run_download_worker(job_id: str, url: str, quality_id: str, cookie_args: dict[str, Any]) -> None:
    ffmpeg_exe = get_ffmpeg_path()
    suffix = "MP3" if quality_id == "audio" else f"{quality_id}p"
    outtmpl = str(DOWNLOADS_DIR / f"%(title).60s [{suffix}-{job_id}].%(ext)s")

    def on_progress(d: dict[str, Any]) -> None:
        state = d.get("status")
        if state == "downloading":
            total = d.get("total_bytes") or d.get("total_bytes_estimate") or 0
            downloaded = d.get("downloaded_bytes") or 0
            pct = round((downloaded / total) * 100, 1) if total else 0.0
            speed_raw = d.get("speed")
            speed_text = f"{speed_raw / (1024 * 1024):.1f} MB/s" if speed_raw else ""
            eta_raw = d.get("eta")
            eta_text = f"{int(eta_raw)}s" if isinstance(eta_raw, (int, float)) else ""
            _update_job(
                job_id,
                status="downloading",
                percent=min(pct, 99.5),
                speed=speed_text,
                eta=eta_text,
            )
        elif state == "finished":
            _update_job(job_id, status="muxing", percent=99.8, speed="", eta="Muxing")

    ydl_opts: dict[str, Any] = {
        "outtmpl": outtmpl,
        "noplaylist": True,
        "quiet": True,
        "no_warnings": True,
        "progress_hooks": [on_progress],
        "restrictfilenames": False,
        "windowsfilenames": True,
    }
    js_rt = resolve_js_runtimes()
    if js_rt:
        ydl_opts["js_runtimes"] = js_rt
    if ffmpeg_exe:
        ydl_opts["ffmpeg_location"] = ffmpeg_exe

    if cookie_args:
        apply_cookies(ydl_opts, cookie_args)

    if quality_id == "audio":
        ydl_opts["format"] = "bestaudio/best"
        if ffmpeg_exe:
            ydl_opts["postprocessors"] = [
                {
                    "key": "FFmpegExtractAudio",
                    "preferredcodec": "mp3",
                    "preferredquality": "320",
                }
            ]
    else:
        max_h = int(quality_id)
        if ffmpeg_exe:
            ydl_opts["format"] = (
                f"bestvideo[height<={max_h}][ext=mp4]+bestaudio[ext=m4a]/"
                f"bestvideo[height<={max_h}]+bestaudio/"
                f"best[height<={max_h}]/best"
            )
            ydl_opts["merge_output_format"] = "mp4"
        else:
            ydl_opts["format"] = f"best[height<={max_h}][ext=mp4]/best[height<={max_h}]/best"

    try:
        _update_job(job_id, status="downloading", percent=1.0)
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(url, download=True)
            prepared = Path(ydl.prepare_filename(info))

        resolved_file: Path | None = None
        if quality_id == "audio" and ffmpeg_exe:
            mp3_candidate = prepared.with_suffix(".mp3")
            if mp3_candidate.exists():
                resolved_file = mp3_candidate
        elif ffmpeg_exe:
            mp4_candidate = prepared.with_suffix(".mp4")
            if mp4_candidate.exists():
                resolved_file = mp4_candidate

        if resolved_file is None:
            if prepared.exists() and not prepared.name.endswith((".part", ".ytdl", ".temp")):
                resolved_file = prepared
            else:
                matches = [
                    p
                    for p in DOWNLOADS_DIR.glob(f"*{job_id}*")
                    if p.is_file() and not p.name.endswith((".part", ".ytdl", ".temp"))
                ]
                if matches:
                    resolved_file = max(matches, key=lambda p: p.stat().st_mtime)

        if resolved_file is None or not resolved_file.exists():
            raise RuntimeError("Download finished but output file was not found.")

        _update_job(
            job_id,
            status="done",
            percent=100.0,
            speed="",
            eta="",
            filename=resolved_file.name,
            filePath=str(resolved_file),
        )
    except Exception as exc:
        _update_job(job_id, status="error", error=str(exc))


class LinkStudioHandler(BaseHTTPRequestHandler):
    server_version = "SpurframeLinkStudio/1.0"

    def log_message(self, format: str, *args: Any) -> None:  # pragma: no cover
        return

    def _allowed_origin(self) -> str | None:
        origin = (self.headers.get("Origin") or "").strip()
        if is_allowed_origin(origin):
            return origin
        return None

    def _send_cors_headers(self) -> None:
        origin = self._allowed_origin()
        if origin:
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")
            self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Content-Type, Access-Control-Request-Private-Network")
            self.send_header("Access-Control-Allow-Private-Network", "true")
            self.send_header("Access-Control-Expose-Headers", "Content-Disposition")

    def do_OPTIONS(self) -> None:
        self.send_response(HTTPStatus.NO_CONTENT)
        self._send_cors_headers()
        self.end_headers()

    def _send_json(self, status: int, payload: dict[str, Any]) -> None:
        raw = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self._send_cors_headers()
        self.end_headers()
        self.wfile.write(raw)

    def _read_json_body(self) -> dict[str, Any]:
        length = int(self.headers.get("Content-Length", "0") or "0")
        if length <= 0 or length > 65_536:
            raise ValueError("Invalid request body length.")
        data = self.rfile.read(length).decode("utf-8")
        parsed = json.loads(data)
        if not isinstance(parsed, dict):
            raise ValueError("Expected JSON object.")
        return parsed

    def do_GET(self) -> None:
        path = urllib.parse.urlparse(self.path).path

        if path == "/" or path == "/index.html":
            html_file = APP_DIR / "index.html"
            raw = html_file.read_bytes()
            self.send_response(HTTPStatus.OK)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(raw)))
            self.end_headers()
            self.wfile.write(raw)
            return

        if path == "/api/health":
            self._send_json(
                HTTPStatus.OK,
                {
                    "ok": True,
                    "ytDlpVersion": getattr(yt_dlp, "version", None).__dict__.get("__version__") if yt_dlp else None,
                    "ffmpegAvailable": bool(get_ffmpeg_path()),
                    "downloadsDir": str(DOWNLOADS_DIR),
                },
            )
            return

        if path.startswith("/api/status/"):
            job_id = path.removeprefix("/api/status/").strip("/")
            with JOBS_LOCK:
                job = JOBS.get(job_id)
                snapshot = dict(job) if job else None
            if not snapshot:
                self._send_json(HTTPStatus.NOT_FOUND, {"error": "Job not found."})
                return
            snapshot.pop("filePath", None)
            self._send_json(HTTPStatus.OK, snapshot)
            return

        if path.startswith("/api/file/"):
            job_id = path.removeprefix("/api/file/").strip("/")
            with JOBS_LOCK:
                job = JOBS.get(job_id)
                file_path = job.get("filePath") if job else None
                filename = job.get("filename") if job else None
            if not file_path or not filename:
                self._send_json(HTTPStatus.NOT_FOUND, {"error": "Download file not ready."})
                return

            resolved = Path(file_path).resolve()
            if resolved.parent != DOWNLOADS_DIR.resolve() or not resolved.exists():
                self._send_json(HTTPStatus.FORBIDDEN, {"error": "Access denied."})
                return

            mime, _ = mimetypes.guess_type(resolved.name)
            size = resolved.stat().st_size
            self.send_response(HTTPStatus.OK)
            self.send_header("Content-Type", mime or "application/octet-stream")
            self.send_header("Content-Length", str(size))
            encoded_name = urllib.parse.quote(filename)
            self.send_header("Content-Disposition", f"attachment; filename*=UTF-8''{encoded_name}")
            self._send_cors_headers()
            self.end_headers()
            with resolved.open("rb") as fh:
                while chunk := fh.read(256 * 1024):
                    self.wfile.write(chunk)
            return

        self._send_json(HTTPStatus.NOT_FOUND, {"error": "Not found."})

    def do_POST(self) -> None:
        path = urllib.parse.urlparse(self.path).path

        if path == "/api/inspect":
            try:
                body = self._read_json_body()
                cookie_args, note = resolve_cookie_args(body)
                result = inspect_media(str(body.get("url", "")), cookie_args)
                if note:
                    result["cookieNote"] = note
                self._send_json(HTTPStatus.OK, result)
            except ValueError as exc:
                self._send_json(HTTPStatus.BAD_REQUEST, {"error": str(exc)})
            except Exception as exc:
                self._send_json(HTTPStatus.UNPROCESSABLE_ENTITY, {"error": str(exc)})
            return

        if path == "/api/download":
            try:
                body = self._read_json_body()
                cookie_args, _note = resolve_cookie_args(body)
                job = start_download_job(
                    str(body.get("url", "")), str(body.get("qualityId", "1080")), cookie_args
                )
                job.pop("filePath", None)
                self._send_json(HTTPStatus.ACCEPTED, job)
            except ValueError as exc:
                self._send_json(HTTPStatus.BAD_REQUEST, {"error": str(exc)})
            except Exception as exc:
                self._send_json(HTTPStatus.INTERNAL_SERVER_ERROR, {"error": str(exc)})
            return

        self._send_json(HTTPStatus.NOT_FOUND, {"error": "Not found."})


def main() -> None:
    parser = argparse.ArgumentParser(description="SPURFRAME Link Studio local server")
    parser.add_argument("--port", type=int, default=4820)
    parser.add_argument("--open", action="store_true", help="Open UI in default browser")
    args = parser.parse_args()

    server = ThreadingHTTPServer(("127.0.0.1", args.port), LinkStudioHandler)
    url = f"http://127.0.0.1:{args.port}/"
    print(f"SPURFRAME Link Studio running locally at {url}")
    print(f"Downloads saved to: {DOWNLOADS_DIR}")
    if args.open:
        threading.Timer(0.6, lambda: webbrowser.open(url)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down Link Studio.")
        server.server_close()


if __name__ == "__main__":
    main()
