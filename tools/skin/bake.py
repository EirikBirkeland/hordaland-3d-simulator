"""Bake repeatable, four-channel surface data for the viewer and GLBs."""
import sys
sys.dont_write_bytecode=True
from pathlib import Path
import zlib, importlib
import numpy as np

root = Path(__file__).resolve().parents[2] / 'public' / 'skin'
large = {'edible_crab','bed_sand','bed_rock','monk','cod','lobster','grenadier','wrasse','octopus'}
def bake(name):
    size = 1024 if name in large else 512
    a = importlib.import_module(name).tile(size)
    assert a.shape == (size,size,4) and np.isfinite(a).all(), name
    assert a.min() >= -.0001 and a.max() <= 1.0001, name
    raw = np.rint(a.clip(0,1)*255).astype('uint8').tobytes()
    (root / (name+'.bin')).write_bytes(zlib.compress(raw,6))
    print(name,size,'mean',a.mean(axis=(0,1),dtype='float64').round(3),'mean slope',round(float(np.abs(np.diff(a[...,1],axis=1)).mean()),4),flush=True)
if __name__ == '__main__':
    root.mkdir(exist_ok=True,parents=True)
    for name in sys.argv[1:] or sorted(p.stem for p in Path(__file__).parent.glob('*.py') if p.stem!='bake' and not p.stem.startswith('_')):
        bake(name)
