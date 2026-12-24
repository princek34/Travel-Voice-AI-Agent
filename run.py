import subprocess
import sys
import os
import time


def run():
    print("=" * 60)
    print("Starting Voyager AI (Backend & Frontend)...")
    print("=" * 60)

    base_dir = os.path.dirname(os.path.abspath(__file__))

    # 1. Locate project virtual environment (.venv with Python 3.11+)
    candidates = [
        os.path.join(base_dir, ".venv", "Scripts", "python.exe"),
        os.path.join(base_dir, "backend", ".venv", "Scripts", "python.exe"),
        os.path.join(base_dir, ".venv", "bin", "python"),
        os.path.join(base_dir, "backend", ".venv", "bin", "python"),
    ]
    venv_python = next((p for p in candidates if os.path.exists(p)), sys.executable)
    print(f"Python Interpreter: {venv_python}")

    # Verify uvicorn is available before launching
    check = subprocess.run(
        [venv_python, "-c", "import uvicorn, fastapi"],
        cwd=base_dir,
        capture_output=True,
        text=True,
    )
    if check.returncode != 0:
        print("\n[ERROR] Missing backend dependencies (uvicorn/fastapi) in:", venv_python)
        print("Fix by running from project root:")
        print("  python -m venv .venv")
        print("  .venv\\Scripts\\python.exe -m pip install -r backend/requirements.txt")
        sys.exit(1)

    env = os.environ.copy()
    env["PYTHONPATH"] = base_dir + (os.pathsep + env["PYTHONPATH"] if env.get("PYTHONPATH") else "")

    # 2. Start FastAPI Backend from repo root (required for 'backend.app.main:app' imports)
    print("Launching FastAPI Backend on http://localhost:8000...")
    backend_proc = subprocess.Popen(
        [venv_python, "-m", "uvicorn", "backend.app.main:app", "--reload", "--host", "127.0.0.1", "--port", "8000"],
        cwd=base_dir,
        env=env,
    )

    # 3. Start Frontend Vite Dev Server
    frontend_dir = os.path.join(base_dir, "frontend")
    print("Launching Frontend Vite Dev Server on http://localhost:5173...")
    npm_cmd = "npm.cmd" if os.name == "nt" else "npm"
    frontend_proc = subprocess.Popen(
        [npm_cmd, "run", "dev"],
        cwd=frontend_dir,
    )

    print("\nVoyager AI is running!")
    print("   - Web Application UI: http://localhost:5173")
    print("   - Backend API Docs:   http://localhost:8000/docs")
    print("   - Press Ctrl+C to terminate both servers.\n")

    try:
        while True:
            time.sleep(1)
            if backend_proc.poll() is not None or frontend_proc.poll() is not None:
                break
    except KeyboardInterrupt:
        print("\nStopping servers...")
    finally:
        for p in [backend_proc, frontend_proc]:
            try:
                p.terminate()
            except Exception:
                pass
        print("Done.")


if __name__ == "__main__":
    run()
