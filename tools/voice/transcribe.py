"""Decode a bounded local memo from stdin. Never log audio or transcripts."""
from pathlib import Path
import io
import sys
import av
import numpy as np
from faster_whisper import WhisperModel

def decode():
    samples = []
    size = 0
    resampler = av.AudioResampler(format="s16", layout="mono", rate=16000)
    with av.open(io.BytesIO(sys.stdin.buffer.read(4000001)), options={"protocol_whitelist":"pipe"}) as source:
        if source.format.name not in {"wav", "mp3", "mov,mp4,m4a,3gp,3g2,mj2", "matroska,webm", "ogg", "flac"}:
            raise ValueError()
        for frame in source.decode(audio=0):
            frame.pts = None
            for mono in resampler.resample(frame):
                size += mono.samples
                if size > 16000 * 120:
                    sys.exit(3)
                samples.append(mono.to_ndarray().reshape(-1))
    return np.concatenate(samples).astype(np.float32) / 32768.0

try:
    audio = decode()
except Exception:
    sys.exit(2)
folder = Path(__file__).resolve().parents[2] / ".voix" / "model"
model = WhisperModel(str(folder), device="cpu", compute_type="int8", cpu_threads=4, local_files_only=True)
segments, _ = model.transcribe(audio, language="fr", initial_prompt="Relevé de chantier de menuiserie. Fenêtres, volets, portes, pose et dépose.", beam_size=5, temperature=0, vad_filter=True, condition_on_previous_text=False)
sys.stdout.buffer.write(" ".join(s.text.strip() for s in segments).strip().encode("utf-8"))
