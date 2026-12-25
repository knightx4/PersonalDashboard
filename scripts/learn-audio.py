"""Record the Listen segments a concept course is missing (docs/LEARN-DIGEST-SPEC.md, "Listening").

    python3 scripts/learn-audio.py texts.json

texts.json comes from `npx tsx scripts/learn-audio.ts texts <digest.json>`.
Each segment missing from public/learn-audio is read by Kokoro, a free
open-source voice model that runs on the CPU, in the voice af_heart, and kept
as a mono MP3 named for its words. Needs `pip install kokoro-onnx soundfile`,
ffmpeg, and the model files kokoro-v1.0.onnx and voices-v1.0.bin from
https://github.com/thewh1teagle/kokoro-onnx/releases (model-files-v1.0) in
the folder KOKORO_DIR names (default /tmp/km).

The words a recording says are the segment's own, with a few spelled out the
way a person reads them aloud ($ amounts, percentages, MACRS); the name stays
the hash of the segment's text, so the player still finds it.
"""
import json
import os
import re
import subprocess
import sys
import tempfile

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

OUT = 'public/learn-audio'
VOICE = 'af_heart'


def aloud(text: str) -> str:
    text = re.sub(r'\$(\d[\d,]*(?:\.\d+)?)( (?:thousand|million|billion|trillion))?\b', r'\1\2 dollars', text)
    text = re.sub(r'(?<![\d.,])1 dollars', '1 dollar', text)
    text = re.sub(r'(\d)%', r'\1 percent', text)
    text = re.sub(r'section (\d+[A-Z]?)\((\w+)\)', r'section \1 \2', text)
    text = text.replace('MACRS', 'Makers').replace('—', ', ').replace('–', ' to ')
    return re.sub(r'\s+', ' ', text).strip()


def main(path: str) -> None:
    os.makedirs(OUT, exist_ok=True)
    folder = os.environ.get('KOKORO_DIR', '/tmp/km')
    kokoro = Kokoro(f'{folder}/kokoro-v1.0.onnx', f'{folder}/voices-v1.0.bin')
    segments = json.load(open(path))
    todo = [s for s in segments if not os.path.exists(f"{OUT}/{s['name']}.mp3")]
    print(f'{len(segments)} segments, {len(todo)} to record', flush=True)
    for at, segment in enumerate(todo, 1):
        audio, rate = kokoro.create(aloud(segment['text']), voice=VOICE, speed=1.0, lang='en-us')
        # A short breath after each segment, so the next starts cleanly.
        audio = np.concatenate([audio, np.zeros(int(rate * 0.5), dtype=audio.dtype)])
        with tempfile.NamedTemporaryFile(suffix='.wav') as wav:
            sf.write(wav.name, audio, rate)
            subprocess.run(
                ['ffmpeg', '-y', '-loglevel', 'error', '-i', wav.name, '-ac', '1', '-b:a', '48k',
                 f"{OUT}/{segment['name']}.mp3"],
                check=True,
            )
        print(f'{at}/{len(todo)} {segment["name"]}', flush=True)


if __name__ == '__main__':
    main(sys.argv[1])
