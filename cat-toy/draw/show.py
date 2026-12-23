"""Draw a few poses side by side, to look at while drawing.   python show.py out.html hang:cross tuck:startled ..."""
import sys
from play import *
out, *names = sys.argv[1:]
x = 0; body = ""
for n in names:
    n, face = (n.split(":") + ["open"])[:2]; s = {**ALL, **S}[n]
    n_, f_ = near(s), far(s)
    body += f'<g transform="translate({x} 0)"><path d="M0 200H250" stroke="#ddd"/><path fill="{INK}" d="{path(f_)}"/><path fill="{INK}" fill-rule="evenodd" d="{path(n_)}"/>{eyes(s, EYES[face])}<text x="8" y="235" font-size="13" font-family="Inter,Helvetica">{n}</text></g>'; x += 260
Path(out).write_text(f'<body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -170 {x} 430" width="{x}" height="430">{body}</svg>')
