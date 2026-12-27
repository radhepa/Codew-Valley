"""Rebuild the orchard keeper in a clean, background Blender process."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from valley_cast import main

if __name__ == "__main__" or globals().get("RUN_MAIN"):
    main("orchard_keeper")
