# Borrow a satellite

A one-page classroom lab. Students pick a real problem, look at it with Sentinel-2, switch to
infrared, turn light into a measurement, teach a small machine learning model to map it, then see
the same place by radar, by heat and by soil moisture. It ends on careers.

The files:

- `index.html`: the lab.
- `tutorial.html`: a follow-up tutorial, false color composites and NDVI from Landsat in QGIS.
  The last screen of the lab links to it.
- `nisar-data.js`: NISAR soil moisture for the scenes that have it.
- `tools/bake_nisar.py`: prepares a NISAR soil moisture raster for a scene.

There is nothing to build or install.

## Put it online with GitHub Pages

1. Create a new public repository on GitHub, for example `satellite-lab`.
2. Upload `index.html`, `tutorial.html` and `nisar-data.js` (Add file, Upload files, Commit).
3. Settings, Pages, Source "Deploy from a branch", branch `main`, folder `/ (root)`, Save.

After a minute the page is at `https://YOUR-USERNAME.github.io/satellite-lab/`.
To put it on an existing site instead, copy `index.html` there under any name, for example
`lab.html`.

You can also open `index.html` by double-clicking it. It needs an internet connection either way.

## Before the session

Open the page with `?presenter` on the end of the address, for example
`https://YOUR-USERNAME.github.io/satellite-lab/?presenter`. That adds:

- the minutes for each step along the top,
- a talking prompt in a dashed box on each step,
- a "Test the data connections" button at the bottom of the page. Press it on the classroom
  wifi. Every line should say ok.

Students use the plain address without `?presenter`.

Links can open straight at a scene and step: `#flood/3` is the flood scene at Measure.
The scene names are `farms`, `flood`, `fire`, `bloom`.

## A 30 minute run

| Minutes | What |
| --- | --- |
| 0 to 4 | Who you are and what the lab does. Students open the page. |
| 4 to 5 | Pick: everyone chooses a problem. |
| 5 to 7 | Look: what can you tell from a normal picture, and what can't you? |
| 7 to 10 | Change the lens: infrared presets, then tap two different things and compare curves. |
| 10 to 13 | Measure: move the line. Let them disagree about where it goes. |
| 13 to 17 | Teach a computer: let it sort the pixels by itself, then paint examples and fix a mistake. |
| 17 to 19 | More eyes: radar, heat, soil moisture, each with a small moving diagram. |
| 19 to 30 | Your turn: the quote, the path of problems, "What problem would you chase?", questions. |

## Looks

The page has three looks. Add one of these to the address to preview it:

- nothing, or `?look=map`: a topographic map sheet (the default)
- `?look=poster`: dark, false color
- `?look=notebook`: a field notebook

To switch the default for everyone, change `DEFAULT_LOOK` near the top of `index.html`.
Combine with the presenter view like this: `?look=poster&presenter`.

## Changing things

The top of the `<script>` in `index.html` has two blocks marked EDIT ME.

- `PRESENTER`: your name, role, quote and the list of problems on the last screen.
- `SCENES`: one entry per card. Change `lat`, `lon` and `km` to move or resize the square.
  `item` is a scene ID from the Planetary Computer catalogue
  (https://planetarycomputer.microsoft.com/explore). Delete `thermal` or `radar` from a scene
  and the page looks for the nearest date itself.

## NISAR soil moisture

The Soil moisture tab in "More eyes" shows NISAR at 200 m for any scene that has an entry in
`nisar-data.js`. A scene without one shows the coarse SMAP map instead. NISAR soil moisture is
not offered by any open map service yet and the files need an Earthdata login, so the page
cannot fetch it live. It is stored with the page.

To add a scene, export the soil moisture layer of a NISAR L3 soil moisture granule as a
georeferenced raster in m3/m3 (GeoTIFF is easiest, any projection), then:

    pip install rasterio numpy pillow
    python tools/bake_nisar.py --scene farms --input nisar_sm.tif --date 2026-07-14

That crops it to the scene's square and rewrites `nisar-data.js`. Commit the file and the tab
switches to NISAR. Scene names are `farms`, `flood`, `fire`, `bloom`.

## Where the data comes from

- Sentinel-2, Sentinel-1 and Landsat images are requested live from the Microsoft Planetary
  Computer. No account or key is needed.
- Soil moisture is NISAR (NASA and ISRO, from the Alaska Satellite Facility) where a scene has
  it, otherwise NASA SMAP Level 4 served by NASA GIBS.
- Place search uses the Open-Meteo geocoding service.
- The Teach step runs two things in the browser: k-means clustering (unsupervised) and a
  logistic regression (supervised), both on nine Sentinel-2 bands. It runs in the
  student's browser. Nothing a student paints or types is sent anywhere.
