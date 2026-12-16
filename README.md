# Satellite Lab

[Open the interactive demo](https://ejalilva.github.io/Satellite-lab/). Ask the organizer for a shared password or use **Request a demo password**. No GitHub account is required. Each visitor works independently. Reloading resets the session.

GitHub Pages serves the encrypted individual tour in `index.html`. The browser checks the code locally. This gate is for demo access only. Source code and sample data are public. Keep sensitive data and live student records off Pages.

To rotate the shared code or refresh the tour after editing lessons, install Python's `cryptography` package and run `python tools/build_pages.py` locally from a full checkout. Save the printed code privately and commit the regenerated `index.html`. Older downloaded copies and Git history remain usable with their original codes. For expiring passes, live voting and shared maps, use the separate [classroom server](CLASSROOM.md).

> **Satellite Lab sign-in** · [Preview the ISS film](media/orbit.mp4) · [Set up a password and the optional website button](CLASSROOM.md#link-from-a-personal-site) · [See sources and animation details](EDITION.md#opening-film)
>
> **Test with a phone** · On trusted private Wi-Fi, run `node rehearse.mjs` with Node.js 22.13 or later. [Try the three-vote experiment](CLASSROOM.md#test-with-a-phone-and-computer).
>
> **Inside the new classroom** · [See the ten missions, the opening film and what changed in each section](EDITION.md).
>
> **GeoClub classroom** · Read [CLASSROOM.md](CLASSROOM.md) for the password-protected server, live polls, activity log and shared maps. It requires Node.js 22.13 or later for local use. Run `node start.mjs` for a private rehearsal. Choose **Staff sign-in** and use the owner credentials printed in Terminal to create one-use or shared temporary passwords. Static GitHub Pages cannot provide authentication or shared data.
>
> The remaining notes below describe the [earlier standalone demo](https://github.com/ejalilva/Satellite-lab/tree/geoclub-spectral-iss). For the current Pages release, use the instructions above.

# Borrow a satellite

A one-page classroom lab. It opens with two real photos (a flower as a bee sees it, a hand as
a pit viper senses it) and a ruler of wavelengths. Then students pick a real problem, look at
it with Sentinel-2, switch to infrared, turn light into a measurement, train a small machine
learning model to map it, and see the same place by radar, by heat and by soil moisture. It
ends on careers.

The files:

- `index.html` contains the demo.
- `landsat9.js` draws the interactive eye and satellite comparison in both versions of the lab.
- `photos/` (included): copies of the three opening photos, see "The opening photos" below.
- `advice.html`: four pieces of career advice for students to read later, each with a
  picture or a video. The last screen of the lab links to it. Edit the wording directly in
  the file. Two pictures load from ehsanjalilvand.com and two videos from YouTube.
- `nisar-data.js`: NISAR soil moisture for the scenes that have it.
- `tools/bake_nisar.py`: prepares a NISAR soil moisture raster for a scene.

There is nothing to build or install.

## Put it online with GitHub Pages

1. Create a new public repository on GitHub, for example `satellite-lab`.
2. Upload `index.html`, `landsat9.js`, `advice.html` and `nisar-data.js` (Add file, Upload files, Commit).
3. Settings, Pages, Source "Deploy from a branch", branch `main`, folder `/ (root)`, Save.

After a minute the page is at `https://YOUR-USERNAME.github.io/satellite-lab/`.
To put it on an existing site instead, copy `index.html` there under any name, for example
`lab.html`. Keep `landsat9.js` alongside it.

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
| 0 to 2 | Who you are. Students open the page. |
| 2 to 5 | Start: eye, camera, the two animal photos, the wavelength slider, a satellite, a fleet of satellites. Then everyone picks a problem. |
| 5 to 7 | Look: what can you tell from a normal picture? Press + and zoom to 10 m pixels. |
| 7 to 10 | Change the lens: infrared presets, then tap two different things and compare curves. |
| 10 to 13 | Measure: move the line. Let them disagree about where it goes. |
| 13 to 18 | Teach a computer: paint two labels, press Train, fix a mistake, train again. Then Compare all three learners and try one stress test. |
| 18 to 20 | More eyes: radar, heat, soil moisture, each with a small moving diagram. |
| 20 to 30 | Your turn: the jobs, "What problem would you chase?", your own story, questions. |

## What the views are made of

- Zoom: press + on the image, then tap a spot. Each press halves the width of the view and
  downloads a sharper image, down to 5.1 km wide, where one dot on screen is one 10 m
  Sentinel-2 pixel. The line under the image says how many pixels each dot blends.
  Examples painted at any zoom all count when the model is trained.
- "Teach a computer" trains only when the Train button is pressed, and shows the model
  improving round by round. "The computer's map" shows the classified map alone; "My labels"
  shows the painted strokes. Strokes painted after the last training stay visible on the map
  until Train is pressed again.
- After the first training a box offers three learners on the same examples: a linear model
  (logistic regression), a random forest (20 trees) and a small neural network that also looks
  at each pixel's neighbors. "Compare all three" puts their maps side by side. Two stress
  tests retrain all three on one tenth of the examples, or with one label in five flipped,
  and report how much each map changed.
- The neural network is a small one that runs in the browser. It is not a foundation model;
  those are described in text with links.
- The algae scene (Lake Erie, 26 August 2024) has an extra "Hundreds of colors" tab in
  "More eyes" that shows NASA PACE chlorophyll for the whole region. Add `pace:true` to another
  scene dated 2024 or later to give it the same tab.

## The opening photos

The first screen shows three photos. The page looks for them in a `photos` folder next to
`index.html` and, if they are not there, loads them from their original sites. If a site
refuses, the photo is replaced by a sentence and the rest of the page works as usual. To make
the photos independent of other sites, save these three files into `photos/` with these names:

| Save as | From | Credit |
| --- | --- | --- |
| `photos/flower-visible-uv.jpg` | https://commons.wikimedia.org/wiki/File:Mimulus_nectar_guide_UV_VIS.jpg | Plantsurfer, [CC BY-SA 2.0 UK](https://creativecommons.org/licenses/by-sa/2.0/uk/), original file |
| `photos/hands-visible.jpg` | https://www.spitzer.caltech.edu/system/avm_images/binaries/2152/larger/sig08-004a.jpg | NASA/JPL-Caltech/R. Hurt (SSC) |
| `photos/hands-infrared.jpg` | https://www.spitzer.caltech.edu/system/avm_images/binaries/2156/larger/sig08-004b.jpg | NASA/JPL-Caltech/R. Hurt (SSC) |

The credits are already printed under the photos and in the footer.

The six round device pictures on the wavelength slider (`photos/ems-*.png`) are already in the
repository. They are cut from NASA's diagram of the electromagnetic spectrum.

## Looks

The page has three looks. Add one of these to the address to preview it:

- nothing, or `?look=map`: a topographic map sheet (the default)
- `?look=poster`: dark, false color
- `?look=notebook`: a field notebook

To switch the default for everyone, change `DEFAULT_LOOK` near the top of `index.html`.
Combine with the presenter view like this: `?look=poster&presenter`.

## Changing things

The top of the `<script>` in `index.html` has two blocks marked EDIT ME.

- `PRESENTER`: your name, role, website and the link to your journey page.
- `SCENES`: one entry per card. Change `lat`, `lon` and `km` to move or resize the square.
  `item` is a scene ID from the Planetary Computer catalogue
  (https://planetarycomputer.microsoft.com/explore). Delete `thermal` or `radar` from a scene
  and the page looks for the nearest date itself.

## NISAR soil moisture

The Soil moisture tab in "More eyes" shows NISAR at 200 m for any scene that has an entry in
`nisar-data.js`. A scene without one shows the coarse SMAP map instead. NISAR soil moisture
files need an Earthdata login and no open map service offers them yet, so the page cannot
fetch them live. A small image per scene is stored with the page.

For the farms scene (Ogallala, 3 July 2026) NISAR passed over the same day. The two frames
that cover it, in the NISAR Provisional Soil Moisture collection at ASF, are:

    NISAR_L3_PR_SME2_024_099_D_067_4005_DHDH_A_20260703T014824_20260703T014859_P05038_N_F_J_001.h5
    NISAR_L3_PR_SME2_024_099_D_068_4005_DHDH_A_20260703T014858_20260703T014933_P05038_N_F_J_001.h5

Download them from https://search.asf.alaska.edu (about 88 MB each), then:

    pip install rasterio numpy pillow h5py
    python tools/bake_nisar.py --scene farms --date 2026-07-03 --input NISAR_L3_PR_SME2_024_099_D_06*.h5

That crops the data to the scene's square and rewrites `nisar-data.js`. Commit the file and
the tab switches to NISAR. If a file holds one layer per retrieval algorithm, choose with
`--algorithm DSG`, `PMI` or `TSR`. `--list` prints what a file contains, and `--dataset` takes
an exact HDF5 path. A GeoTIFF of soil moisture in m3/m3 works as `--input` too.
Scene names are `farms`, `flood`, `fire`, `bloom`.

No computer handy? Open `tools/nisar_colab.ipynb` in Google Colab, which also works in a phone
browser: https://colab.research.google.com/github/ejalilva/Satellite-lab/blob/main/tools/nisar_colab.ipynb
It downloads the files with your own Earthdata login, runs the script and hands you
`nisar-data.js` to upload.

The .h5 reader and the notebook were written without a real NISAR file to test against. If it cannot find the
layer or the grid coordinates it says so and stops.

## Where the data comes from

- Sentinel-2, Sentinel-1 and Landsat images are requested live from the Microsoft Planetary
  Computer. No account or key is needed.
- Soil moisture is NISAR (NASA and ISRO, from the Alaska Satellite Facility) where a scene has
  it, otherwise NASA SMAP Level 4 served by NASA GIBS.
- Place search uses the Open-Meteo geocoding service.
- The Teach step runs entirely in the student's browser: logistic regression, a random
  forest, a small neural network and k-means clustering, all on nine Sentinel-2 bands.
  Nothing a student paints or types is sent anywhere.
