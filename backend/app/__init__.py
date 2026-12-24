# backend/app package
from pathlib import Path
import sys

# Ensure the repository root is on sys.path so `backend.app.*` imports work
# even when commands are executed from inside the `backend/` directory.
_REPO_ROOT = str(Path(__file__).resolve().parents[2])
if _REPO_ROOT not in sys.path:
    sys.path.insert(0, _REPO_ROOT)
