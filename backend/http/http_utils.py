from pathlib import Path
from fastapi.responses import FileResponse, JSONResponse, Response

ROOT_DIR = Path(__file__).parent.parent.parent.resolve()

MIME_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
}


def serve_static_asset(url_path: str) -> Response:
    relative = url_path.strip("/") or "index.html"

    try:
        file_path = (ROOT_DIR / relative).resolve()
    except Exception:
        return JSONResponse(status_code=403, content={"error": "Forbidden path."})

    if not str(file_path).startswith(str(ROOT_DIR)):
        return JSONResponse(status_code=403, content={"error": "Forbidden path."})

    if not file_path.exists() or file_path.is_dir():
        return JSONResponse(status_code=404, content={"error": "File not found."})

    media_type = MIME_TYPES.get(file_path.suffix, "application/octet-stream")
    return FileResponse(str(file_path), media_type=media_type)
