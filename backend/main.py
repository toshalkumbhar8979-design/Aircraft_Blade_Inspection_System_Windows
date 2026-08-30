import os
import shutil
import uuid
import zipfile
from datetime import datetime, timedelta, timezone
import cv2
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Security, UploadFile, File, Response, Depends, Cookie, status
from fastapi.security import APIKeyCookie
from fastapi.responses import JSONResponse, FileResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import subprocess, jwt, sys
import platform
import asyncio

# Renamed on import to avoid colliding with the /predict route function below.
from model import predict as run_prediction, retrain, save_model as save_trained_model

from camera_start import _launch_camera_app

load_dotenv("../.env")
WORK_DIR = os.getenv("WORK_DIR", "..")

SECRET_KEY = os.getenv("SECRET_KEY", "BFL")
ALGORITHM = "HS256"
STORAGE_DIR = os.path.join(WORK_DIR, os.getenv("STORAGE_DIR", "storage"))
RESULT_DIR = os.path.join(STORAGE_DIR, os.getenv("RESULT_DIR", "results"))
UPLOAD_DIR = os.path.join(STORAGE_DIR, os.getenv("UPLOAD_DIR", "uploads"))
RETRAIN_DIR = os.getenv("RETRAIN_DIR","retrain")
RETRAIN_DIR = os.path.join(STORAGE_DIR,RETRAIN_DIR)
QUICK_UPLOAD_DIR = os.path.join(WORK_DIR, "quick_uploads")
DEFECTIVE_DIR = os.path.join(STORAGE_DIR, "defective")
os.makedirs(STORAGE_DIR, exist_ok=True)
os.makedirs(UPLOAD_DIR, exist_ok=True)
os.makedirs(RESULT_DIR, exist_ok=True)
os.makedirs(RETRAIN_DIR,exist_ok=True)
os.makedirs(QUICK_UPLOAD_DIR, exist_ok=True)
os.makedirs(DEFECTIVE_DIR, exist_ok=True)

cookie_scheme = APIKeyCookie(name="session_token", auto_error=False)


class MarkImageRequest(BaseModel):
    filename: str
    decision: str
    result_filename: str | None = None
    defect_names: list[str] | None = None
    defect_count: int = 0


def _copy_upload_to_disk(source, destination: str):
    with open(destination, "wb") as buffer:
        shutil.copyfileobj(source, buffer)


def _extract_zip_file(archive_path: str, destination: str):
    with zipfile.ZipFile(archive_path, "r") as zf:
        zf.extractall(destination)


def _clear_folder_contents(path: str):
    os.makedirs(path, exist_ok=True)
    for item in os.listdir(path):
        item_path = os.path.join(path, item)
        if os.path.isdir(item_path):
            shutil.rmtree(item_path, ignore_errors=True)
        else:
            os.remove(item_path)


def _open_folder(path: str):
    if platform.system() == "Windows":
        os.startfile(path)
    elif platform.system() == "Darwin":
        subprocess.Popen(["open", path])
    else:
        subprocess.Popen(["xdg-open", path])


def _classify_defect_status(defect_names: list[str] | None, defect_count: int) -> str:
    if defect_count <= 0:
        return "clear"

    normalized = [name.lower() for name in (defect_names or []) if name]
    if any("fingerprint" in name or "stain" in name for name in normalized):
        return "solvable"
    if any(name != "pocket" for name in normalized):
        return "defective"
    return "clear"


def create_session_token(session_id: str):
    """Encodes the session ID and an expiration time into a signed JWT."""
    payload = {
        "session_id": session_id,
        "exp": datetime.now(timezone.utc) + timedelta(hours=2)
    }
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def verify_and_refresh_session(token: str = Security(cookie_scheme)):
    """
    Fail-safe session resolver.  Never raises 401 – if the cookie is
    missing, expired, or invalid we fall back to today's most-recent
    upload folder or mint a brand-new session id.
    """
    if token:
        try:
            payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
            return payload["session_id"], False
        except Exception:
            pass  # any JWT error → fall through to folder/new-session logic

    # Fallback 1: reuse today's latest session folder
    today_prefix = datetime.now().strftime("%Y-%m-%d")
    if os.path.exists(UPLOAD_DIR):
        today_folders = [
            f for f in os.listdir(UPLOAD_DIR)
            if f.startswith(today_prefix) and os.path.isdir(os.path.join(UPLOAD_DIR, f))
        ]
        if today_folders:
            today_folders.sort(
                key=lambda x: os.path.getmtime(os.path.join(UPLOAD_DIR, x)),
                reverse=True,
            )
            folder_name = today_folders[0]
            parts = folder_name.split("_", 1)
            if len(parts) == 2:
                return parts[1], True

    # Fallback 2: brand-new session
    new_session_id = uuid.uuid4().hex
    return new_session_id, True


def set_session_cookie(response: Response, token: str):
    response.set_cookie(
        key="session_token",
        value=token,
        httponly=True,
        samesite="lax",
        secure=False,
        max_age=7200
    )


def get_session_folder_name(session_id: str) -> str:
    date_str = datetime.now().strftime("%Y-%m-%d")
    return f"{date_str}_{session_id}"


app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:8001",
        "http://127.0.0.1:8001",
        "http://0.0.0.0:5173",
        "http://0.0.0.0:8001",
        "http://localhost",
        "http://localhost:80",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def start(response: Response, session_token: str = Cookie(None)):
    if session_token:
        try:
            payload = jwt.decode(
                session_token,
                SECRET_KEY,
                algorithms=[ALGORITHM]
            )

            session_id = payload["session_id"]

            return {
                "Hello": "World",
                "session_id": session_id,
                "status": "existing_session"
            }

        except jwt.ExpiredSignatureError:
            print("Cookie expired")

        except jwt.InvalidTokenError:
            print("Invalid cookie")

    session_id = uuid.uuid4().hex
    token = create_session_token(session_id)
    set_session_cookie(response, token)

    return {
        "Hello": "World",
        "session_id": session_id,
        "status": "new_session"
    }


@app.post("/upload-image")
async def upload_image(
    response: Response,
    file: UploadFile = File(...),
    session_data: tuple = Depends(verify_and_refresh_session)
):
    """Creates a date_session_id folder and saves the file inside it."""
    session_id, needs_refresh = session_data

    if needs_refresh:
        new_token = create_session_token(session_id)
        set_session_cookie(response, new_token)

    folder_name = get_session_folder_name(session_id)
    session_folder_path = os.path.join(UPLOAD_DIR, folder_name)
    os.makedirs(session_folder_path, exist_ok=True)
    file_path = os.path.join(session_folder_path, file.filename)

    await asyncio.to_thread(_copy_upload_to_disk, file.file, file_path)

    return {
        "message": "Image uploaded successfully",
        "folder_name": folder_name,
        "saved_folder": folder_name,
        "saved_path": file_path,
        "session_status": "refreshed" if needs_refresh else "active"
    }


_camera_process = None


@app.post("/camera")
async def camera_start(
    response: Response,
    session_data: tuple = Depends(verify_and_refresh_session)
):
    global _camera_process

    session_id, needs_refresh = session_data

    if needs_refresh:
        new_token = create_session_token(session_id)
        set_session_cookie(response, new_token)

    folder_name = get_session_folder_name(session_id)
    session_folder_path = os.path.join(UPLOAD_DIR, folder_name)
    os.makedirs(session_folder_path, exist_ok=True)

    if _camera_process and _camera_process.poll() is None:
        _camera_process.terminate()
        try:
            _camera_process.wait(timeout=5)
        except subprocess.TimeoutExpired:
            _camera_process.kill()

        _camera_process = None

        return {"status": "stopped", "folder_name": folder_name}

    try:
        _camera_process = await asyncio.to_thread(
            _launch_camera_app,
            os.getcwd(),
            save_path=session_folder_path,
        )
    except Exception as exc:
        # Typical cause: backend running inside Docker / Linux where the
        # UVCham.dll + PyQt5 camera app cannot access the camera hardware.
        return {
            "status": "error",
            "folder_name": folder_name,
            "save_path": session_folder_path,
            "message": str(exc),
        }

    return {
        "status": "started",
        "folder_name": folder_name,
        "save_path": session_folder_path,
        "pid": _camera_process.pid if _camera_process else None
    }


@app.get("/images")
async def list_images(session_data: tuple = Depends(verify_and_refresh_session)):
    session_id, needs_refresh = session_data
    folder_name = get_session_folder_name(session_id)
    session_folder_path = os.path.join(UPLOAD_DIR, folder_name)

    if not os.path.exists(session_folder_path):
        return {"images": []}

    images = [
        f for f in os.listdir(session_folder_path)
        if os.path.isfile(os.path.join(session_folder_path, f))
    ]
    return {"images": images}


@app.get("/images/{filename}")
async def get_image(
    filename: str,
    session_data: tuple = Depends(verify_and_refresh_session),
):
    session_id, needs_refresh = session_data
    folder_name = get_session_folder_name(session_id)
    session_folder_path = os.path.join(UPLOAD_DIR, folder_name)

    # Guard against path traversal (e.g. "../../etc/passwd")
    safe_filename = os.path.basename(filename)
    file_path = os.path.join(session_folder_path, safe_filename)

    if not os.path.abspath(file_path).startswith(os.path.abspath(session_folder_path)):
        raise HTTPException(status_code=400, detail="Invalid filename")

    if not os.path.isfile(file_path):
        raise HTTPException(status_code=404, detail="Image not found")

    return FileResponse(file_path)


@app.get("/results/{filename}")
async def get_result_image(
    filename: str,
    session_data: tuple = Depends(verify_and_refresh_session),
):
    """Serves a predicted/annotated image from this session's results folder."""
    session_id, needs_refresh = session_data
    folder_name = get_session_folder_name(session_id)
    result_folder_path = os.path.join(RESULT_DIR, folder_name)

    safe_filename = os.path.basename(filename)
    file_path = os.path.join(result_folder_path, safe_filename)

    if not os.path.abspath(file_path).startswith(os.path.abspath(result_folder_path)):
        raise HTTPException(status_code=400, detail="Invalid filename")

    if not os.path.isfile(file_path):
        raise HTTPException(status_code=404, detail="Result image not found")

    return FileResponse(file_path)


@app.post("/predict")
async def predict_all(
    session_data: tuple = Depends(verify_and_refresh_session)
):
    session_id, needs_refresh = session_data
    folder_name = get_session_folder_name(session_id)
    session_folder_path = os.path.join(UPLOAD_DIR, folder_name)

    if not os.path.exists(session_folder_path):
        raise HTTPException(status_code=404, detail="No uploaded images found for this session")

    result_folder_path = os.path.join(RESULT_DIR, folder_name)
    os.makedirs(result_folder_path, exist_ok=True)

    items = [
        f for f in os.listdir(session_folder_path)
        if os.path.isfile(os.path.join(session_folder_path, f))
    ]

    results = []

    for item in items:
        item_path = os.path.join(session_folder_path, item)

        prediction = await asyncio.to_thread(run_prediction, item_path)


        annotated_vis = prediction.get("hrnet_output")
        output_filename = f"predicted_{item}"

        if annotated_vis is not None:
            output_path = os.path.join(result_folder_path, output_filename)
            await asyncio.to_thread(cv2.imwrite, output_path, annotated_vis)
        result_entry = dict(prediction)
        result_entry["filename"] = item
        result_entry["result_filename"] = output_filename
        result_entry.pop("hrnet_output", None)  # raw array isn't JSON-serializable
        result_entry.pop("blade_image", None)   # raw array isn't JSON-serializable

        results.append(result_entry)

    # Save predictions to file for report generation
    import json
    predictions_path = os.path.join(result_folder_path, "predictions.json")
    with open(predictions_path, "w", encoding="utf-8") as f:
        json.dump(results, f, indent=2)

    return {
        "message": "Prediction completed",
        "result_folder": result_folder_path,
        "results": results,
    }

@app.post("/start-labeling")
async def start_labeling_endpoint(
    response: Response,
    session_data: tuple = Depends(verify_and_refresh_session)
):
    session_id, needs_refresh = session_data

    if needs_refresh:
        new_token = create_session_token(session_id)
        set_session_cookie(response, new_token)

    script_path = os.path.abspath(os.path.join(os.getcwd(), "labeling.py"))
    if not os.path.exists(script_path):
        raise HTTPException(status_code=404, detail="Labeling script not found")

    try:
        process = subprocess.Popen(
            [sys.executable, script_path],
            cwd=os.getcwd(),
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Could not start labeling tool: {exc}") from exc

    return {
        "message": "Labeling tool started successfully",
        "pid": process.pid,
    }


@app.post("/mark-image-status")
async def mark_image_status(
    payload: MarkImageRequest,
    response: Response,
    session_data: tuple = Depends(verify_and_refresh_session)
):
    session_id, needs_refresh = session_data

    if needs_refresh:
        new_token = create_session_token(session_id)
        set_session_cookie(response, new_token)

    if payload.decision not in {"clear", "defective", "retrain"}:
        raise HTTPException(status_code=400, detail="Invalid decision")

    folder_name = get_session_folder_name(session_id)
    session_folder_path = os.path.join(UPLOAD_DIR, folder_name)
    result_folder_path = os.path.join(RESULT_DIR, folder_name)
    safe_filename = os.path.basename(payload.filename)
    source_path = os.path.join(session_folder_path, safe_filename)
    output_path = None

    if payload.result_filename:
        output_candidate = os.path.join(result_folder_path, os.path.basename(payload.result_filename))
        if os.path.isfile(output_candidate):
            output_path = output_candidate

    if output_path is None and not os.path.isfile(source_path):
        raise HTTPException(status_code=404, detail="Image not found")

    if payload.decision == "clear":
        return {
            "message": "Image marked as clear",
            "status": "clear",
        }

    image_source = output_path or source_path

    if payload.decision == "retrain":
        original_name, ext = os.path.splitext(safe_filename)
        destination_name = f"{original_name}{ext}"
        destination_path = os.path.join(QUICK_UPLOAD_DIR, destination_name)

        if os.path.exists(destination_path):
            stem, suffix = os.path.splitext(destination_name)
            counter = 1
            while os.path.exists(os.path.join(QUICK_UPLOAD_DIR, f"{stem}_{counter}{suffix}")):
                counter += 1
            destination_path = os.path.join(QUICK_UPLOAD_DIR, f"{stem}_{counter}{suffix}")

        await asyncio.to_thread(shutil.copy2, image_source, destination_path)

        metadata = {
            "source_filename": safe_filename,
            "session_id": session_id,
            "date": datetime.now().strftime("%Y-%m-%d"),
            "decision": "retrain",
            "result_filename": payload.result_filename,
        }
        with open(f"{destination_path}.json", "w", encoding="utf-8") as handle:
            import json
            json.dump(metadata, handle, indent=2)

        return {
            "message": "Image moved to quick uploads for retraining",
            "status": "retrain",
            "saved_path": destination_path,
        }

    defect_status = _classify_defect_status(payload.defect_names, payload.defect_count)
    if defect_status == "clear":
        return {
            "message": "Image marked as clear",
            "status": "clear",
        }

    original_name, ext = os.path.splitext(safe_filename)
    date_str = datetime.now().strftime("%Y-%m-%d")
    destination_name = f"{original_name}_{session_id}_{date_str}{ext}"
    destination_path = os.path.join(DEFECTIVE_DIR, destination_name)

    if os.path.exists(destination_path):
        stem, suffix = os.path.splitext(destination_name)
        counter = 1
        while os.path.exists(os.path.join(DEFECTIVE_DIR, f"{stem}_{counter}{suffix}")):
            counter += 1
        destination_path = os.path.join(DEFECTIVE_DIR, f"{stem}_{counter}{suffix}")

    await asyncio.to_thread(shutil.copy2, image_source, destination_path)

    metadata = {
        "source_filename": safe_filename,
        "session_id": session_id,
        "date": date_str,
        "status": defect_status,
        "defect_names": payload.defect_names or [],
        "defect_count": payload.defect_count,
    }
    with open(f"{destination_path}.json", "w", encoding="utf-8") as handle:
        import json
        json.dump(metadata, handle, indent=2)

    return {
        "message": "Image marked as defective",
        "status": defect_status,
        "saved_path": destination_path,
    }


@app.post("/open-quick-upload")
async def open_quick_upload_folder(
    response: Response,
    session_data: tuple = Depends(verify_and_refresh_session)
):
    session_id, needs_refresh = session_data

    if needs_refresh:
        new_token = create_session_token(session_id)
        set_session_cookie(response, new_token)

    os.makedirs(QUICK_UPLOAD_DIR, exist_ok=True)

    try:
        await asyncio.to_thread(_open_folder, QUICK_UPLOAD_DIR)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Could not open folder: {exc}") from exc

    return {
        "message": "Quick upload folder opened",
        "folder": QUICK_UPLOAD_DIR,
    }


# ---------------------------------------------------------------------------
# OTA system update (Method A: Script-Based GitHub OTA)
# ---------------------------------------------------------------------------
# Launches ota_update.bat on the host machine: git pull --ff-only ->
# docker compose up --build -d. Inspection data under ./storage is never
# touched by the update. Works when the backend runs natively on the
# station PC; inside Docker the container has no access to the host
# Git repo, so we return a hint to run the script by hand.

_OTA_SCRIPT_PATH = os.path.abspath(
    os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "ota_update.bat")
)
_OTA_LAST_LAUNCH: datetime | None = None


@app.post("/system-update")
async def system_update_endpoint(
    response: Response,
    session_data: tuple = Depends(verify_and_refresh_session),
):
    """Kicks off an OTA software update on the station PC (non-blocking)."""
    global _OTA_LAST_LAUNCH

    session_id, needs_refresh = session_data
    if needs_refresh:
        set_session_cookie(response, create_session_token(session_id))

    if platform.system() != "Windows":
        raise HTTPException(
            status_code=501,
            detail="OTA launch is only supported from the Windows station PC.",
        )

    if not os.path.exists(_OTA_SCRIPT_PATH):
        raise HTTPException(
            status_code=404,
            detail=(
                "ota_update.bat not found next to the project root. "
                "Run it manually from the system folder."
            ),
        )

    # Simple re-trigger guard so a double-tap cannot stack two consoles.
    if _OTA_LAST_LAUNCH and (datetime.now(timezone.utc) - _OTA_LAST_LAUNCH) < timedelta(seconds=30):
        raise HTTPException(
            status_code=409,
            detail="An OTA update was launched less than 30 seconds ago - check its console window.",
        )

    try:
        subprocess.Popen(
            ["cmd", "/c", "start", "BladeSystem-OTA-Update", _OTA_SCRIPT_PATH],
            cwd=os.path.dirname(_OTA_SCRIPT_PATH),
            creationflags=subprocess.CREATE_NEW_CONSOLE,
        )
        _OTA_LAST_LAUNCH = datetime.now(timezone.utc)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Could not launch OTA update: {exc}") from exc

    return {
        "message": (
            "OTA update launched on the station PC. "
            "Follow progress in the opened console window."
        ),
        "script": os.path.basename(_OTA_SCRIPT_PATH),
    }


@app.post("/retrain")
async def retrain_endpoint(
    session_data: tuple = Depends(verify_and_refresh_session)
):
    session_id, needs_refresh = session_data

    result = await asyncio.to_thread(retrain)

    await asyncio.to_thread(_clear_folder_contents, RETRAIN_DIR)
    await asyncio.to_thread(_clear_folder_contents, QUICK_UPLOAD_DIR)

    return {
        "message": "Retraining completed",
        "status": "done" if result["is_updated"] else "scrapped",
        "is_updated": result["is_updated"],
        "response": result["response"]
    }


@app.post("/save-model")
async def save_model_endpoint(
    session_data: tuple = Depends(verify_and_refresh_session)
):
    session_id, needs_refresh = session_data

    result = await asyncio.to_thread(save_trained_model)

    if result.get("saved"):
        return {
            "message": result["message"],
            "saved": True,
        }

    return {
        "message": result["message"],
        "saved": False,
    }, 404


@app.post("/upload-retrain-zip")
async def upload_retrain_zip(
    file: UploadFile = File(...),
    session_data: tuple = Depends(verify_and_refresh_session)
):
    session_id, needs_refresh = session_data

    if not file.filename or not file.filename.lower().endswith(".zip"):
        raise HTTPException(status_code=400, detail="Please upload a .zip file")

    os.makedirs(RETRAIN_DIR, exist_ok=True)

    temp_zip_path = os.path.join(RETRAIN_DIR, f"{uuid.uuid4().hex}_{file.filename}")
    await asyncio.to_thread(_copy_upload_to_disk, file.file, temp_zip_path)

    try:
        await asyncio.to_thread(_extract_zip_file, temp_zip_path, RETRAIN_DIR)
    except Exception as exc:
        os.remove(temp_zip_path)
        raise HTTPException(status_code=400, detail=f"Failed to extract zip file: {exc}") from exc

    os.remove(temp_zip_path)

    return {
        "message": "Retraining dataset uploaded and extracted successfully",
        "folder": RETRAIN_DIR,
    }


@app.get("/generate-pdf-report/{session_id}")
async def generate_pdf_report_endpoint(session_id: str):
    session_dir = os.path.join(RESULT_DIR, session_id)
    if not os.path.exists(session_dir):
        # fallback to the most recent session
        if os.path.exists(RESULT_DIR) and os.listdir(RESULT_DIR):
            session_id = sorted(os.listdir(RESULT_DIR))[-1]
            session_dir = os.path.join(RESULT_DIR, session_id)
        else:
            raise HTTPException(status_code=404, detail="Session not found")

    from pdf_generator import create_pdf_report
    report_path = os.path.join(session_dir, f"{session_id}_report.pdf")
    create_pdf_report(session_dir, report_path)

    return FileResponse(
        path=report_path,
        filename=f"Inspection_Report_{session_id}.pdf",
        media_type="application/pdf"
    )


# Static files should be mounted last so they don't block API routes
app.mount("/results", StaticFiles(directory=RESULT_DIR), name="results")

if __name__ == "__main__":
    import uvicorn
    MAIN_PORT = int(os.getenv("MAIN_PORT", 8001))
    uvicorn.run("main:app", host="0.0.0.0", port=MAIN_PORT, reload=True)