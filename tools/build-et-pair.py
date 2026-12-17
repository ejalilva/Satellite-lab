"""Rebuild the classroom's paired NDVI and ET layer from the published OpenET demo.
Usage: python tools/build-et-pair.py collection_overpass.ipynb
Requires Pillow, NumPy and SciPy. The notebook is read only as JSON, never run.
Source (Apache 2.0): https://github.com/Open-ET/openet-ssebop/blob/3e03b05765e0d49c692f0901977be6989fdf98bd/examples/collection_overpass.ipynb
"""
import base64
import hashlib
import io
import json
import sys
from pathlib import Path
from PIL import Image
import numpy as np
from scipy.spatial import cKDTree

def decode(raw, scale):
    # Map each rendered color to the nearest of 256 points on the published ramp.
    rgb = np.asarray(Image.open(io.BytesIO(raw)).convert("RGB"), float)
    if rgb.shape != (385, 768, 3):
        raise ValueError("Unexpected dimensions")
    ramp = np.array([list(bytes.fromhex(c)) for c in scale.split()])
    lut = np.stack([np.interp(np.linspace(0, len(x)-1, 256), np.arange(len(x)), x)
                    for x in ramp.T], axis=-1)
    return cKDTree(lut).query(rgb)

doc = json.loads(Path(sys.argv[1]).read_text())
imgs = [base64.b64decode(out["data"]["image/png"]) for cell in doc["cells"]
        for out in cell.get("outputs", []) if "image/png" in out.get("data", {})]
if len(imgs) != 4:
    raise ValueError("Expected four maps in the published notebook")
if hashlib.sha256(imgs[0]).hexdigest() != '3be569a56b149fb21bd92d3ed12a732014c0b45fc7226bd8238df73c92356af6' or hashlib.sha256(imgs[3]).hexdigest() != 'fedfff13492fccfc00a5a0ccf81a1ab2e3a977640d82fcaf2627519810392892':
    raise ValueError("Use the notebook revision in this script's documentation")
en, n = decode(imgs[0], "EFE7E1 003300")
ee, e = decode(imgs[3], "DEC29B E6CDA1 EDD9A6 F5E4A9 FFF4AD C3E683 6BCC5C 3BB369 20998F 1C8691 16678A 114982 0B2C7A")
# Red stores NDVI (-0.1 to 0.9), green stores ET (0 to 12 mm/day), blue stores
# the larger distance from a color ramp. Report only approximate local medians.
pair = np.stack([n, e, np.minimum(255, np.maximum(en, ee).round())], axis=2).astype("uint8")
Image.fromarray(pair).save(Path(__file__).resolve().parents[1]/"media"/"et-pair.png", optimize=True)
for x,y in [(417,255), (265,168), (154,206), (62,211)]:
    patch = pair[y-2:y+3, x-2:x+3]
    retained = patch[patch[:,:,2] <= 40]
    assert len(retained) >= 13
    n,e,_ = np.sort(retained, axis=0)[len(retained)//2].astype(float)
    print(f"({x},{y}) NDVI ~ {n/255-0.1:.2f}, ET ~ {e*12/255:.1f} mm/day")
