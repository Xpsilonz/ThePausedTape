#!/usr/bin/env python3
"""Make placeholder tape audio from a tape JSON file, using ffmpeg.

For each side that has an "audio" path, it writes an MP3 with:
  - quiet tape hiss for the whole side,
  - a warbly "voice-like" murmur during every subtitle line,
so you can hear that subtitles and audio stay in sync.

Usage (from the project root):
    python3 tools/make_placeholder_audio.py public/content/tapes/placeholder.json

Re-run it whenever you change subtitle timings. Replace the MP3s with real audio later.
"""
import json
import subprocess
import sys
from pathlib import Path

PUBLIC = Path(__file__).resolve().parent.parent / "public"


def make_side(side_name, side):
    out = PUBLIC / side["audio"].lstrip("/")
    out.parent.mkdir(parents=True, exist_ok=True)
    length = side["length"]

    # 1 while a subtitle line is playing, 0 otherwise
    gate = "+".join(f"between(t,{s['start']},{s['end']})" for s in side.get("subtitles", [])) or "0"
    # A low tone that wobbles in pitch, pulsing ~4 times a second like syllables
    murmur = (
        "0.3*sin(2*PI*(170+25*sin(2*PI*0.6*t))*t)"
        "*(0.55+0.45*sin(2*PI*3.7*t))"
        f"*({gate})"
    )
    cmd = [
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
        "-f", "lavfi", "-i", f"aevalsrc='{murmur}':s=22050:d={length}",
        "-f", "lavfi", "-i", f"anoisesrc=color=pink:amplitude=0.006:r=22050:d={length}",
        "-filter_complex", "[0][1]amix=inputs=2:normalize=0,lowpass=f=3500",
        "-ac", "1", "-b:a", "64k", str(out),
    ]
    subprocess.run(cmd, check=True)
    print(f"Side {side_name}: {out.relative_to(PUBLIC.parent)} ({length}s)")


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    tape = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    for name, side in tape["sides"].items():
        if side.get("audio"):
            make_side(name, side)


if __name__ == "__main__":
    main()
