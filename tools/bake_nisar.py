#!/usr/bin/env python3
"""Turn a NISAR soil moisture raster into the small image the lab page shows.

    pip install rasterio numpy pillow
    python tools/bake_nisar.py --scene farms --input nisar_sm.tif --date 2026-07-14

--input is any georeferenced raster of volumetric soil moisture (m3/m3) that
rasterio can open: a GeoTIFF exported from the NISAR L3 soil moisture product,
a NetCDF variable, or a GDAL subdataset string. Any projection works.
The script crops it to the scene's square (read from index.html), writes it
into nisar-data.js, and the Soil moisture tab of that scene switches to NISAR.
"""
import argparse, base64, io, json, math, pathlib, re, sys
import numpy as np
import rasterio
from rasterio.transform import from_bounds
from rasterio.warp import Resampling, reproject
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = ROOT / "nisar-data.js"
HEAD = ("// NISAR soil moisture for the lab's scenes. Written by tools/bake_nisar.py.\n"
        "// Scenes without an entry show the SMAP map instead.\n")


def scene_box(scene):
    """Same square the page asks the image services for."""
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    m = re.search(rf"\b{re.escape(scene)}:\s*\{{.*?lat:\s*(-?[\d.]+),\s*lon:\s*(-?[\d.]+),\s*km:\s*([\d.]+)", html, re.S)
    if not m:
        sys.exit(f'No scene called "{scene}" with lat, lon and km was found in index.html.')
    lat, lon, km = map(float, m.groups())
    dlat = km / 2 / 110.574
    dlon = km / 2 / (111.32 * math.cos(math.radians(lat)))
    return lon - dlon, lat - dlat, lon + dlon, lat + dlat


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--scene", required=True, help="scene name in index.html: farms, flood, fire or bloom")
    ap.add_argument("--input", required=True, help="soil moisture raster, m3/m3")
    ap.add_argument("--date", required=True, help="date of the NISAR pass, YYYY-MM-DD")
    ap.add_argument("--band", type=int, default=1)
    ap.add_argument("--scale", type=float, default=1.0, help="multiply values by this to get m3/m3 (0.01 if stored as percent)")
    ap.add_argument("--max", type=float, default=0.6, help="wettest value kept, m3/m3")
    ap.add_argument("--size", type=int, default=512)
    a = ap.parse_args()
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", a.date):
        sys.exit("--date must look like 2026-07-14")

    w, s, e, n = scene_box(a.scene)
    dst = np.full((a.size, a.size), np.nan, dtype="float32")
    try:
        src = rasterio.open(a.input)
    except rasterio.errors.RasterioIOError as err:
        sys.exit(f"Could not open {a.input}: {err}")
    with src:
        if src.crs is None:
            sys.exit("The input has no projection information, so it cannot be placed on the map.")
        reproject(source=rasterio.band(src, a.band), destination=dst,
                  src_nodata=src.nodata, dst_nodata=np.nan,
                  dst_transform=from_bounds(w, s, e, n, a.size, a.size), dst_crs="EPSG:4326",
                  resampling=Resampling.nearest)        # nearest keeps NISAR's own 200 m pixels visible
    v = dst * a.scale
    ok = np.isfinite(v) & (v > 0) & (v <= 1)
    cover = ok.mean() * 100
    if cover < 5:
        sys.exit(f"Only {cover:.1f}% of the scene square has soil moisture values. Check the input covers "
                 f"lon {w:.3f} to {e:.3f}, lat {s:.3f} to {n:.3f}, and that --scale is right.")
    grey = np.where(ok, np.clip(v / a.max, 0, 1) * 255, 0).round().astype("uint8")
    buf = io.BytesIO()
    Image.fromarray(np.dstack([grey, np.where(ok, 255, 0).astype("uint8")]), "LA").save(buf, "PNG", optimize=True)

    store = {}
    if DATA.exists():
        m = re.search(r"window\.NISAR\s*=\s*(\{.*\})\s*;", DATA.read_text(encoding="utf-8"), re.S)
        if m:
            store = json.loads(m.group(1))
    store[a.scene] = {"date": a.date, "max": a.max, "png": "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode()}
    DATA.write_text(HEAD + "window.NISAR = " + json.dumps(store, indent=1) + ";\n", encoding="utf-8")
    print(f"{a.scene}: {cover:.0f}% of the square covered, {v[ok].min():.2f} to {v[ok].max():.2f} m3/m3, "
          f"{len(buf.getvalue()) // 1024} KB written to {DATA.name}")


if __name__ == "__main__":
    main()
