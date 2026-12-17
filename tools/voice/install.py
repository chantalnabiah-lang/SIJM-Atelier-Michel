"""Install the local French recognizer without sending audio off-device."""
from pathlib import Path
import hashlib
import shutil
import subprocess
import venv
import os

here = Path(__file__).resolve().parent
target = here.parents[1] / ".voix"
model = target / "model"
model.mkdir(parents=True, exist_ok=True)
venv.EnvBuilder(with_pip=True).create(target)
python = target / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
subprocess.run([python, "-m", "pip", "install", "--no-cache-dir", "faster-whisper==1.2.1"], check=True)
subprocess.run([shutil.which("npm"), "ci", "--ignore-scripts", "--no-audit", "--no-fund"], cwd=here, check=True)
parts = [here / "node_modules" / "@skillninja" / f"shortmovie-telop-model-p{i}" for i in range(4)]
binary = model / "model.bin.tmp"
with binary.open("wb") as stream:
    for i, folder in enumerate(parts):
        with (folder / f"model.bin.part{i}").open("rb") as src:
            shutil.copyfileobj(src, stream)
with binary.open("rb") as src:
    if hashlib.file_digest(src, "sha256").hexdigest() != "ca732cb1379efc49417d028465f543d83a39de2c61f3027678de103dc404ce73":
        raise RuntimeError("Modèle incomplet ou modifié")
for name in ("config", "preprocessor_config", "tokenizer", "vocabulary"):
    shutil.copy(parts[0] / (name + ".json"), model)
binary.replace(model / "model.bin")
print("Whisper small prêt pour le français")
