import os
import platform
import subprocess
import sys

_MODULE_DIR = os.path.dirname(os.path.realpath(__file__))


def _running_inside_container() -> bool:
    """Return True when the backend is running inside a Docker/LXC container."""
    return any(os.path.exists(m) for m in ("/.dockerenv", "/run/.containerenv"))


def _launch_camera_app(cam1_path=None, save_path=None):
    """Spawn pic_clicker.py (the UVCham camera control app) as a subprocess.

    The UVCham camera tool can only run on a real **Windows** PC:

    * ``uvcham.py`` loads ``uvcham.dll`` (a native Windows DLL via ctypes)
    * ``pic_clicker.py`` is a PyQt5 desktop app that talks to the USB camera
      hardware attached to that machine

    When the backend runs inside a container (Docker) or on Linux/macOS the
    camera app cannot be started from here, so we raise a clear
    ``RuntimeError`` instead of silently launching a process that is doomed to
    crash. The UI shows that message so the operator knows the capture tool
    must run on the Windows host.

    ``save_path`` is passed as ``sys.argv[1]`` to pic_clicker.py so captured
    frames are written straight into the active session folder.
    """
    # The UVCham camera library is Windows-only.
    if platform.system() != "Windows" or _running_inside_container():
        where = "the Docker container" if _running_inside_container() else platform.system()
        raise RuntimeError(
            "Camera capture needs the UVCham.dll + PyQt5 camera app, which "
            "can only run on the Windows host PC. This backend is running in "
            f"{where}. Please run the backend natively on the camera PC "
            "(`cd backend && py main.py`) or launch pic_clicker.py directly, "
            "then use Upload Images to load the captured photos."
        )

    # Locate pic_clicker.py next to this module (fall back to the caller's cwd).
    candidates = []
    if cam1_path:
        candidates.append(os.path.join(cam1_path, "pic_clicker.py"))
    candidates.append(os.path.join(_MODULE_DIR, "pic_clicker.py"))
    cam_path = next((p for p in candidates if os.path.exists(p)), None)

    if not cam_path:
        raise RuntimeError(
            "pic_clicker.py (camera control app) was not found in the backend "
            "folder, so the UVCham camera app could not be started."
        )

    # Work from the folder containing pic_clicker.py so Blade_angles.xlsx and
    # uvcham.dll are resolved correctly.
    work_dir = os.path.dirname(cam_path)

    if save_path:
        os.makedirs(save_path, exist_ok=True)
        args = [sys.executable, cam_path, save_path]
    else:
        args = [sys.executable, cam_path]

    print("[Camera] Launching pic_clicker.py (UVCham)...")
    creationflags = getattr(subprocess, "CREATE_NEW_PROCESS_GROUP", 0) if os.name == "nt" else 0
    proc = subprocess.Popen(args, cwd=work_dir, creationflags=creationflags)
    print(f"[Camera] pic_clicker.py launched (PID {proc.pid})")
    return proc