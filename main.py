import uvicorn
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from backend.config.env import HOST, PORT
from backend.services.planner_pipeline import run_planner_pipeline
from backend.http.http_utils import serve_static_asset

app = FastAPI()


@app.post("/api/plan-request")
async def plan_request(request: Request):
    try:
        body = await request.json()
    except Exception:
        return JSONResponse(status_code=400, content={"error": "Invalid JSON request body."})

    if "intake" not in body:
        return JSONResponse(status_code=400, content={"error": "Missing `intake` payload."})

    try:
        result = await run_planner_pipeline(body["intake"])
        return JSONResponse(content=result)
    except Exception as e:
        return JSONResponse(status_code=500, content={"error": str(e) or "Unexpected server error."})


@app.get("/{full_path:path}")
async def serve_static(full_path: str):
    return serve_static_asset(full_path)


if __name__ == "__main__":
    uvicorn.run("main:app", host=HOST, port=PORT, reload=False)
