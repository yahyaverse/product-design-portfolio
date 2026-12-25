# Makes ../bell.mp3, one ring of the baking timer: three soft notes, then quiet, 2.196 seconds in all. It needs ffmpeg.
# Run it from this folder: python3 bell.py
# timer.js puts copies of it after a long silence. That only works because every 72 bytes of the file are one piece of
# 36 milliseconds that stands on its own (no "reservoir") and because there is nothing else in the file (no tags).
import math, os, struct, subprocess, tempfile, wave

rate, piece, pieces = 16000, 576, 61        # Samples a second, samples in a piece, and pieces in one ring.
total = piece * pieces
sound = [0.0] * total
for i, pitch in enumerate((880, 1109, 1319)):
    start = int((0.02 + i * 0.18) * rate)
    for n in range(int(1.4 * rate)):
        t = n / rate
        loud = min(1, t / 0.01) * 1e-4 ** (max(0, t - 0.01) / 1.39)  # Quick to start, slow to fade.
        if start + n < total:
            sound[start + n] += loud * math.sin(2 * math.pi * pitch * t)
top = max(map(abs, sound))

with tempfile.TemporaryDirectory() as folder:
    plain, small = os.path.join(folder, 'ring.wav'), os.path.join(folder, 'rings.mp3')
    with wave.open(plain, 'wb') as file:
        file.setnchannels(1); file.setsampwidth(2); file.setframerate(rate)
        file.writeframes(b''.join(struct.pack('<h', int(x / top * 0.7 * 32767)) for x in sound))
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-stream_loop', '2', '-i', plain, '-ar', str(rate), '-ac', '1', '-c:a', 'libmp3lame',
                    '-b:a', '16k', '-reservoir', '0', '-write_xing', '0', '-id3v2_version', '0', small], check=True)
    rings = open(small, 'rb').read()

# The middle one of three, so its start and end join up with a copy of itself.
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'bell.mp3'), 'wb').write(rings[pieces * 72:pieces * 72 * 2])
