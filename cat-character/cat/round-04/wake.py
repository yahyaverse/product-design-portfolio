"""Round 4: the wake-up, tuned. A small dip before the rise, then a slower climb and a longer settle."""
import importlib.util, sys
from pathlib import Path
HERE = Path(__file__).parent
sys.path.insert(0, str(HERE.parent / "round-02"))
import numpy as np
from rig import S, A
_s = importlib.util.spec_from_file_location("wake_timeline", HERE.parent / "round-02" / "timeline.py")
T = importlib.util.module_from_spec(_s); _s.loader.exec_module(T)

S["dip"] = dict(S["ears"], head=A(126, 176), skull=A(1.1, .9), ears=A(.9), eyes=A(126, 178, 1.02), hsize=A(78, 19))
late = lambda keys, frm: [(round(t + 1, 2), v) for t, v in keys if t >= frm]
T.MAIN = [(0, "puddle"), (.9, "puddle"), (1.4, "peek"), (2.55, "peek"), (3.05, "ears"), (3.55, "ears"), (3.9, "dip"), (4.95, "tall"), (5.6, "sit")] + late(T.MAIN, 5.1)
T.LIDS = [k for k in T.LIDS if k[0] < 5] + late(T.LIDS, 5.1)
T.LOOK = [k for k in T.LOOK if k[0] < 4] + [(5.6, (0, 0))] + late(T.LOOK, 5.2)
T.END, T.SWAY = 13.0, 8.8
at, END = T.at, T.END
