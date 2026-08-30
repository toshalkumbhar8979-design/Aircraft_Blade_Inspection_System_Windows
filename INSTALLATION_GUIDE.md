# Aircraft Blade Inspection System - Installation Guide

This guide is based on the actual project structure and startup scripts in this repository. It covers the Windows installation flow, backend/frontend startup, Docker option, and the required environment settings.

## 1. Project Overview

This project contains:

- Backend: Python + FastAPI + OpenCV + PyTorch + YOLO/HRNet workflows
- Frontend: React + Vite
- Storage folders for uploads, results, retraining data, and defective outputs
- Runtime ports:
  - Backend: 8001
  - Frontend/Vite dev server: 5173
  - Docker/Nginx proxy: 5173 -> backend/frontend via nginx on port 80 internally

The main startup script used by the repo is:

- `faultdetection.bat` for Windows quick startup
- `start.bat` for Docker-based startup
- `backend/main.py` for backend server
- `frontend/npm run dev` for frontend application

---

## 2. System Requirements

### Required

- Windows 10 or Windows 11
- Git
- Python 3.11.x
- Node.js 22.x LTS
- Access to the internet to install dependencies

### Optional but recommended

- Docker Desktop for Windows
- VS Code
- A terminal such as PowerShell or Command Prompt

### Notes

The Docker configuration uses:

- Python image: `python:3.11-slim`
- Node image: `node:22`

The backend dependencies list is in `requirements_minimal.txt` and `backend/requirements.txt`.

---

## 3. Clone the Repository

Open PowerShell in the directory where you want to store the project, then run:

```powershell
git clone <repository-url>
cd Aircraft_Blade_Inspection_System_Windows
```

If you already have the project downloaded, skip this step and go to the next section.

---

## 4. Create the Python Environment

From the project root run:

```powershell
py -m venv bfl_venv
```

If `py` is not recognized, use:

```powershell
python -m venv bfl_venv
```

Activate the environment:

### PowerShell

```powershell
.\bfl_venv\Scripts\Activate.ps1
```

If script execution is blocked, run:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy RemoteSigned
.\bfl_venv\Scripts\Activate.ps1
```

### Command Prompt

```cmd
bfl_venv\Scripts\activate.bat
```

---

## 5. Install Python Dependencies

With the virtual environment active, install dependencies from the project root:

```powershell
python -m pip install --upgrade pip
pip install -r .\requirements_minimal.txt
```

This repository also contains a backend requirements file:

```powershell
pip install -r .\backend\requirements.txt
```

The project startup script uses `requirements_minimal.txt`, so that is the recommended base install for a standard Windows setup.

---

## 6. Configure Environment Variables

The backend loads environment settings from a file named `.env` in the project root.

There is a template file in the repo:

- `.env.example`

Create your environment file by copying it:

```powershell
Copy-Item .env.example .env
```

Then open `.env` and confirm the values.

The sample file contains values such as:

```env
WORK_DIR = ..
SECRET_KEY = "add a random int value here"
UPLOAD_DIR = uploads
STORAGE_DIR = storage
RESULT_DIR = results
RETRAIN_DIR = retrain
HOST = localhost
MAIN_PORT = 8000
PORT = 8080
DOCKER_BIND_IP = 0.0.0.0
```

Important notes:

- `SECRET_KEY` should be a random secure value.
- `WORK_DIR` should remain as `..` unless you intentionally change the project layout.
- `HOST` can remain `localhost` for local use.
- `UPLOAD_DIR`, `STORAGE_DIR`, `RESULT_DIR`, and `RETRAIN_DIR` should normally remain as-is.

The backend code loads the file with:

```python
load_dotenv("../.env")
```

So the `.env` file must exist in the project root and match the layout used by the application.

---

## 7. Install Frontend Dependencies

Open a new PowerShell window in the project root and run:

```powershell
cd frontend
npm install
```

This installs the React + Vite app declared in `frontend/package.json`.

If Node/npm is not installed, install Node.js 22 LTS first.

---

## 8. Create Required Storage Folders

The backend creates these folders automatically when it starts, but you can also create them manually:

```powershell
mkdir storage
mkdir storage\uploads
mkdir storage\results
mkdir storage\retrain
mkdir storage\defective
mkdir quick_uploads
mkdir backend\models
```

The backend code expects these directories to exist:

- `storage/uploads`
- `storage/results`
- `storage/retrain`
- `storage/defective`
- `quick_uploads`
- `backend/models`

---

## 9. Start the Backend

From the project root, with the virtual environment active:

```powershell
cd backend
python main.py
```

This starts the FastAPI backend on:

- `http://localhost:8001`

The backend also allows CORS from:

- `http://localhost:5173`
- `http://127.0.0.1:5173`
- `http://localhost:8001`
- `http://127.0.0.1:8001`

You can also run it manually with Uvicorn if needed:

```powershell
cd backend
uvicorn main:app --host 0.0.0.0 --port 8001 --reload
```

---

## 10. Start the Frontend

Open a second terminal and run:

```powershell
cd frontend
npm run dev
```

This starts the Vite frontend on:

- `http://localhost:5173`

If the app is used on a tablet or another device on the same Wi-Fi network, the project docs mention checking your IP address with:

```powershell
ipconfig
```

Then use the IPv4 address, for example:

```text
http://192.168.1.50:5173
```

---

## 11. Open the App in a Browser

After both services are running, open:

```text
http://localhost:5173
```

If the frontend and backend are both running correctly, the app should load and communicate with the backend on port 8001.

---

## 12. Quick Startup Scripts Provided by the Project

### Option A: Windows batch script

From the project root, run:

```powershell
.\faultdetection.bat
```

This script:

- checks for/create `bfl_venv`
- installs Python dependencies if needed
- checks frontend dependencies
- starts backend on port 8001
- starts frontend on port 5173

This is the easiest method for local Windows use.

### Option B: Docker startup

From the project root:

```powershell
docker compose up --build
```

Or use the provided script:

```powershell
.\start.bat
```

The repository's Docker setup includes:

- `backend` service
- `frontend` service
- `nginx` service

It exposes the app at:

```text
http://localhost:5173
```

The Docker setup uses nginx to proxy requests to the backend and frontend services.

---

## 13. Docker Installation (if using Docker)

### Prerequisites

- Docker Desktop installed and running
- WSL2 enabled on Windows for full compatibility

### Commands

From the project root:

```powershell
docker compose up --build
```

To stop it:

```powershell
docker compose down
```

This repo also includes:

- `docker-compose.yml`
- `backend/Dockerfile`
- `frontend/Dockerfile`
- `nginx/nginx.conf`

These files define the containerized deployment and port mapping.

---

## 14. Useful Project-Specific Notes

### 1. Port requirements

The project expects:

- 8001 for backend
- 5173 for frontend

If another service is already using these ports, stop it before starting the app.

### 2. Backend runtime folders

The backend creates and uses:

- `storage/uploads`
- `storage/results`
- `storage/retrain`
- `storage/defective`
- `quick_uploads`

### 3. Model files

The repo includes model files in:

- `backend/models/blade_detect.pt`
- `backend/models/hr_net.pth`

These are expected by the project and are referenced by the backend code.

### 4. One-time startup check

The provided script `faultdetection.bat` acts as the main quick installer/run script and is the simplest path for local use.

---

## 15. Common Installation Problems and Fixes

### Python environment not recognized

Use:

```powershell
py -m venv bfl_venv
```

or:

```powershell
python -m venv bfl_venv
```

### PowerShell blocks activation script

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy RemoteSigned
.\bfl_venv\Scripts\Activate.ps1
```

### npm install fails

Check that Node.js is installed and version is compatible:

```powershell
node -v
npm -v
```

The frontend Dockerfile uses Node 22, so Node 22 LTS is the safest choice.

### Port 8001 or 5173 is already in use

Check the ports and stop the other process:

```powershell
netstat -ano | findstr :8001
netstat -ano | findstr :5173
```

Then stop the process using Task Manager or PowerShell.

### Missing backend dependencies

Reinstall:

```powershell
pip install -r .\requirements_minimal.txt
```

or:

```powershell
pip install -r .\backend\requirements.txt
```

---

## 16. Recommended Setup for Local Use

For a standard local Windows workstation, use this sequence:

```powershell
git clone <repo-url>
cd Aircraft_Blade_Inspection_System_Windows
py -m venv bfl_venv
.\bfl_venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r .\requirements_minimal.txt
Copy-Item .env.example .env
cd frontend
npm install
cd ..
```

Then start the app:

### Terminal 1

```powershell
cd backend
python main.py
```

### Terminal 2

```powershell
cd frontend
npm run dev
```

Then open:

```text
http://localhost:5173
```

---

## 17. Final Notes

This project is designed for local Windows use and also supports Docker-based deployment. The ideal setup is:

1. Create the virtual environment
2. Install Python requirements
3. Create `.env`
4. Install Node dependencies
5. Start backend and frontend
6. Open the app in a browser

The repository includes convenience scripts to automate this process, especially `faultdetection.bat` and `start.bat`.

---

## 18. Quick Reference Commands

### Setup

```powershell
py -m venv bfl_venv
.\bfl_venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r .\requirements_minimal.txt
Copy-Item .env.example .env
cd frontend
npm install
```

### Start backend

```powershell
cd ..\backend
python main.py
```

### Start frontend

```powershell
cd ..\frontend
npm run dev
```

### Docker

```powershell
docker compose up --build
```

### Browser URL

```text
http://localhost:5173
```
