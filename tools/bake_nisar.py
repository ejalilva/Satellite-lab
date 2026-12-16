#!/usr/bin/env python3
"""Turn NISAR soil moisture into the small image the lab page shows.

    pip install rasterio numpy pillow h5py

    # straight from NISAR Level 3 soil moisture files (.h5), one or more frames:
    python tools/bake_nisar.py --scene farms --date 2026-07-03 --input NISAR_L3_PR_SME2_*.h5

    # or from any georeferenced raster of soil moisture in m3/m3 (GeoTIFF, NetCDF variable, ...):
    python tools/bake_nisar.py --scene farms --date 2026-07-03 --input nisar_sm.tif

The script crops the data to the scene's square (read from app/classroom-preview.html) and writes it into
nisar-data.js. The Soil moisture tab of that scene then shows NISAR instead of SMAP.

For .h5 files the script looks for a 2-D dataset with "soilMoisture" in its name. If the file
holds several (one per retrieval algorithm), pick one with --algorithm, or give the exact
HDF5 path with --dataset. Run with --list to print what is inside a file.
"""
import argparse, base64, glob, io, json, math, pathlib, re, sys
import numpy as np
import rasterio
from rasterio.transform import Affine, from_bounds
from rasterio.warp import Resampling, reproject
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = ROOT / "app/scripts/nisar-data.js"
HEAD = ("// NISAR soil moisture for the lab's scenes. Written by tools/bake_nisar.py.\n"
        "// Scenes without an entry show the SMAP map instead.\n")


def scene_box(scene):
    """Same square the page asks the image services for."""
    html = (ROOT / "app/classroom-preview.html").read_text(encoding="utf-8")
    m = re.search(rf"\b{re.escape(scene)}:\s*\{{.*?lat:\s*(-?[\d.]+),\s*lon:\s*(-?[\d.]+),\s*km:\s*([\d.]+)", html, re.S)
    if not m:
        sys.exit(f'No scene called "{scene}" with lat, lon and km was found in app/classroom-preview.html.')
    lat, lon, km = map(float, m.groups())
    dlat = km / 2 / 110.574
    dlon = km / 2 / (111.32 * math.cos(math.radians(lat)))
    return lon - dlon, lat - dlat, lon + dlon, lat + dlat


def h5_datasets(f):
    out = []
    f.visititems(lambda name, obj: out.append(("/" + name, obj)) if hasattr(obj, "shape") else None)
    return out


def read_h5(path, algorithm, dataset, list_only):
    """Return (array, transform, crs, nodata) for the soil moisture layer of a NISAR .h5 file."""
    import h5py
    with h5py.File(path, "r") as f:
        items = h5_datasets(f)
        if list_only:
            for name, d in items:
                print(f"{name}  shape={d.shape} dtype={d.dtype}")
            return None
        if dataset:
            if dataset not in f:
                sys.exit(f"{path} has no dataset {dataset}. Run with --list to see what it holds.")
            name, d = dataset, f[dataset]
        else:
            cands = [(n, d) for n, d in items if d.ndim == 2 and "soilmoisture" in n.lower().replace("_", "")
                     and not any(w in n.lower() for w in ("uncert", "flag", "mask", "error", "qual"))]
            if not cands:
                sys.exit(f"No 2-D soil moisture dataset was found in {path}. Run with --list, then pass --dataset.")
            pick = [c for c in cands if algorithm.lower() in c[0].lower()] or cands
            name, d = pick[0]
            if len(cands) > 1:
                print("soil moisture layers in this file:", ", ".join(n for n, _ in cands))
            print("using", name)
        arr = d[()].astype("float32")
        nodata = d.attrs.get("_FillValue", None)
        if nodata is not None:
            nodata = float(np.ravel(nodata)[0])
        # grid coordinates: 1-D x and y arrays matching the layer's shape, searched from its own group upward
        def find(axis_len, words):
            group = name.rsplit("/", 1)[0]
            while True:
                for n, c in items:
                    if n.rsplit("/", 1)[0] == group and c.ndim == 1 and c.shape[0] == axis_len \
                            and any(n.rsplit("/", 1)[1].lower().startswith(w) for w in words):
                        return c[()].astype("float64")
                if not group:
                    return None
                group = group.rsplit("/", 1)[0]
        x = find(arr.shape[1], ("x", "lon", "easting"))
        y = find(arr.shape[0], ("y", "lat", "northing"))
        if x is None or y is None:
            sys.exit(f"Could not find the x and y coordinate arrays for {name} in {path}. "
                     "Export the layer to a GeoTIFF instead and pass that.")
        epsg = None
        for n, c in items:
            if n.rsplit("/", 1)[1].lower() in ("projection", "epsg", "crs"):
                for key in ("epsg_code", "epsg", "EPSG"):
                    if key in c.attrs:
                        epsg = int(np.ravel(c.attrs[key])[0])
                if epsg is None and c.shape == () and np.issubdtype(c.dtype, np.integer):
                    epsg = int(c[()])
                if epsg:
                    break
        if not epsg:
            lonlat = abs(x).max() <= 360 and abs(y).max() <= 90
            epsg = 4326 if lonlat else 6933      # NISAR Level 3 uses the global EASE-Grid 2.0
            print(f"no projection code found in the file, assuming EPSG:{epsg}")
        dx, dy = x[1] - x[0], y[1] - y[0]
        transform = Affine(dx, 0, x[0] - dx / 2, 0, dy, y[0] - dy / 2)
        return arr, transform, f"EPSG:{epsg}", nodata


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--scene", help="scene name in app/classroom-preview.html: farms, flood, fire or bloom")
    ap.add_argument("--input", required=True, nargs="+", help="NISAR .h5 file(s), or a soil moisture raster in m3/m3")
    ap.add_argument("--date", help="date of the NISAR pass, YYYY-MM-DD")
    ap.add_argument("--algorithm", default="DSG", help="which retrieval to use when an .h5 file holds several (default DSG)")
    ap.add_argument("--dataset", help="exact HDF5 path of the soil moisture layer, if the automatic search picks wrong")
    ap.add_argument("--list", action="store_true", help="print the datasets inside the .h5 file(s) and stop")
    ap.add_argument("--band", type=int, default=1)
    ap.add_argument("--scale", type=float, default=1.0, help="multiply values by this to get m3/m3 (0.01 if stored as percent)")
    ap.add_argument("--max", type=float, default=0.6, help="wettest value kept, m3/m3")
    ap.add_argument("--size", type=int, default=512)
    a = ap.parse_args()
    files = [f for pat in a.input for f in (sorted(glob.glob(pat)) or [pat])]
    if a.list:
        for f in files:
            print("==", f)
            read_h5(f, a.algorithm, a.dataset, True)
        return
    if not a.scene or not a.date:
        sys.exit("--scene and --date are needed.")
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", a.date):
        sys.exit("--date must look like 2026-07-03")

    w, s, e, n = scene_box(a.scene)
    grid = from_bounds(w, s, e, n, a.size, a.size)
    out = np.full((a.size, a.size), np.nan, dtype="float32")
    for path in files:
        dst = np.full((a.size, a.size), np.nan, dtype="float32")
        kw = dict(destination=dst, dst_nodata=np.nan, dst_transform=grid, dst_crs="EPSG:4326",
                  resampling=Resampling.nearest)        # nearest keeps NISAR's own 200 m pixels visible
        if path.lower().endswith((".h5", ".hdf5", ".he5")):
            arr, transform, crs, nodata = read_h5(path, a.algorithm, a.dataset, False)
            reproject(source=arr, src_transform=transform, src_crs=crs, src_nodata=nodata, **kw)
        else:
            try:
                src = rasterio.open(path)
            except rasterio.errors.RasterioIOError as err:
                sys.exit(f"Could not open {path}: {err}")
            with src:
                if src.crs is None:
                    sys.exit(f"{path} has no projection information, so it cannot be placed on the map.")
                reproject(source=rasterio.band(src, a.band), src_nodata=src.nodata, **kw)
        v = dst * a.scale
        good = np.isfinite(v) & (v > 0) & (v <= 1)
        out = np.where(np.isnan(out) & good, v, out)       # later files fill gaps left by earlier ones

    ok = np.isfinite(out)
    cover = ok.mean() * 100
    if cover < 5:
        sys.exit(f"Only {cover:.1f}% of the scene square has soil moisture values. Check the input covers "
                 f"lon {w:.3f} to {e:.3f}, lat {s:.3f} to {n:.3f}, and that --scale is right.")
    grey = np.where(ok, np.clip(out / a.max, 0, 1) * 255, 0).round().astype("uint8")
    buf = io.BytesIO()
    Image.fromarray(np.dstack([grey, np.where(ok, 255, 0).astype("uint8")]), "LA").save(buf, "PNG", optimize=True)

    store = {}
    if DATA.exists():
        m = re.search(r"window\.NISAR\s*=\s*(\{.*\})\s*;", DATA.read_text(encoding="utf-8"), re.S)
        if m:
            store = json.loads(m.group(1))
    store[a.scene] = {"date": a.date, "max": a.max, "png": "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode()}
    DATA.write_text(HEAD + "window.NISAR = " + json.dumps(store, indent=1) + ";\n", encoding="utf-8")
    print(f"{a.scene}: {cover:.0f}% of the square covered, {out[ok].min():.2f} to {out[ok].max():.2f} m3/m3, "
          f"{len(buf.getvalue()) // 1024} KB written to {DATA.name}")


if __name__ == "__main__":
    main()
