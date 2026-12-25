"""Draw a move as a strip of frames, to check nothing breaks on the way.   python strip.py out.html raise_ 10"""
import sys
import bake
from play import *
out, name, n = sys.argv[1], sys.argv[2], int(sys.argv[3]); keys = SCRUBS.get(name); end = keys[-1][0] if keys else bake.J[name]["end"]
body = ""
for i in range(n):
    s, e = bake.at(name, end * i / (n - 1)); p = bake.nape(s); f_, n_ = far(s), near(s)
    body += f'<g transform="translate({i * 230} 0)"><path d="M0 200H220" stroke="#ddd"/><path fill="{INK}" d="{path(f_)}"/><path fill="{INK}" fill-rule="evenodd" d="{path(n_)}"/>{eyes(s, e[6:13])}<circle cx="{p[0]}" cy="{p[1]}" r="3" fill="red"/><text x="8" y="235" font-size="13">{end * i / (n - 1):.2f}</text></g>'
Path(out).write_text(f'<body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -170 {n * 230} 430" width="{n * 230}" height="430">{body}</svg>')
