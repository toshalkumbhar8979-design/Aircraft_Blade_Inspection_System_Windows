============================================================
  Aircraft Turbine Blade Defect Detection System (Windows Guide)
============================================================

HOW TO RUN ON WINDOWS:

Option 1: Double-click 'faultdetection.bat'
-------------------------------------------
1. Simply double click 'faultdetection.bat'.
2. It will automatically check/create the Python environment, install dependencies, and launch both the Backend and Frontend.
3. Open your browser at: http://localhost:5173

Option 2: Using Docker (Recommended for Production)
---------------------------------------------------
1. Install Docker Desktop for Windows.
2. Open Command Prompt in this folder and run:
   docker compose up --build
3. Open your browser at: http://localhost:5173

Option 3: Manual Command Prompt Setup
--------------------------------------
1. Open CMD in this folder:
   py -m venv bfl_venv
   bfl_venv\Scripts\activate.bat
   pip install -r requirements_minimal.txt

2. Run Backend:
   cd backend
   python main.py

3. Run Frontend (in a new CMD window):
   cd frontend
   npm install
   npm run dev

============================================================
FOR IPAD / TABLET DEMO ON WI-FI:
1. Open CMD and type: ipconfig
2. Look for "IPv4 Address" (e.g. 192.168.1.50)
3. On your iPad connected to the same Wi-Fi, open:
   http://192.168.1.50:5173
============================================================
