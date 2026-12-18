"""Rebuild the Sacramento Valley temperature data from USGS Landsat Collection 2.

Run python tools/build-et-temperature.py [cache_directory] after building et-pair.
Requires NumPy, tifffile and Pillow. Reads public Level-2 Science Product
temperature and QA_PIXEL crops from the Microsoft Planetary Computer data API.
https://www.usgs.gov/landsat-missions/landsat-collection-2-surface-temperature
https://www.usgs.gov/landsat-missions/landsat-collection-2-quality-assessment-bands
"""
from pathlib import Path
import sys
from urllib.request import urlopen

import numpy as np
from PIL import Image
from tifffile import TiffFile

MEDIA = Path(__file__).resolve().parents[1] / "media"
CACHE = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("et-temperature-cache")
# The 0.4° by 0.2° Earth Engine preview from the pinned SSEBop notebook
# has a padded 385th row. These display bounds were fitted by matching
# red/NIR-derived NDVI features in latitude strips to the published grid.
BBOX = "-121.7265,38.63973,-121.3265,38.84025"
WEST, SOUTH, EAST, NORTH = map(float, BBOX.split(","))
W, H = 768, 385
DAYS = ("03", "11", "19", "27")
POINTS = [(417, 255), (72, 59), (151, 214), (599, 128)]


def read(day, sensor, asset):
    item = f"{sensor}_L2SP_044033_201807{day}_02_T1"
    path = CACHE / f"{day}-{asset}.tif"
    if not path.exists():
        url = (f"https://planetarycomputer.microsoft.com/api/data/v1/item/bbox/{BBOX}/{W}x{H}.tif"
               f"?collection=landsat-c2-l2&item={item}&assets={asset}&nodata=0&resampling=nearest")
        with urlopen(url, timeout=90) as response:
            path.write_bytes(response.read())
    with TiffFile(path) as tif:
        page = tif.pages[0]
        assert np.allclose(page.tags["ModelTiepointTag"].value[3:5], [WEST, NORTH], rtol=0, atol=1e-8)
        assert np.allclose(page.tags["ModelPixelScaleTag"].value[:2],
                           [(EAST-WEST)/W, (NORTH-SOUTH)/H], rtol=0, atol=1e-9)
        arr = page.asarray()
    assert arr.shape == (H, W, 2) and arr.dtype == np.uint16
    return arr[:, :, 0], arr[:, :, 1] != 0


def temperature(day):
    l8 = day in ("03", "19")
    sensor = "LC08" if l8 else "LE07"
    # ST_B10 on Landsat 8 and ST_B6 on Landsat 7.
    dn, valid = read(day, sensor, "lwir11" if l8 else "lwir")
    qa, qa_valid = read(day, sensor, "qa_pixel")
    # Exclude fill, dilated cloud, cirrus (L8), cloud, shadow and snow.
    valid &= qa_valid & (dn != 0) & ((qa & 63) == 0)
    return np.where(valid, dn * 0.00341802 + 149.0 - 273.15, np.nan)


def build():
    CACHE.mkdir(exist_ok=True, parents=True)
    dates = np.array([temperature(d) for d in DAYS])
    mean = np.nanmean(dates, axis=0)
    # The RGB channels hold independent data. 0 is missing. 1 DN is 0.2 °C.
    channels = np.stack([mean, dates[0], dates[2]], axis=-1)
    encoded = np.rint((channels - 15) * 5)
    assert np.nanmin(encoded) >= 1 and np.nanmax(encoded) <= 255
    data = np.nan_to_num(encoded).astype("uint8")
    pair = np.array(Image.open(MEDIA / "et-pair.png"))
    for letter, (x, y) in zip("ABCD", POINTS):
        patch = np.s_[y-2:y+3, x-2:x+3]
        assert np.all(np.isfinite(dates[:, patch[0], patch[1]]))
        n, e, _ = np.median(pair[patch], axis=(0, 1))
        assert n == 199 and np.max(pair[patch][:, :, 2]) <= 40
        print(letter, f"NDVI {n/255-.1:.2f}, ET {e*12/255:.1f} mm/day, "
              f"surface {np.median(mean[patch]):.1f} °C")
    Image.fromarray(data).save(MEDIA / "et-temperature.png", optimize=True)


if __name__ == "__main__":
    build()
