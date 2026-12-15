# Borrow a satellite · GeoClub

## Host a class

1. Use the HTTPS classroom link supplied by the organizer. Enter the `host` username and its password on the projector. Give the separate `student` credentials to participants privately. Sign out after the session.
2. Choose a mission. Select **Present results** to display the question, QR code and poll. Each submitted answer adds one dot to its option. Changing the answer moves that dot. Counts and percentages update as submissions arrive. Anyone signed in can vote, including the presenter.
3. Scan the QR code on a second device. It opens the same question after sign-in. The link contains only the mission and step. For example, `#fire/1` opens the wildfire poll and `#fire/4` opens the labeling map.
4. In agriculture, flood or wildfire, choose **Train AI together**. Wait for **Live**. Paint at least two classes per student. Choose **+ Zoom in** and tap a location. The eastern quarter is reserved for comparing predictions. Wait for **Saving…** to finish before leaving the page.
5. Compare a single student's labels with the pooled class. The baseline student is included in the pool. Use equal counts to control sample size. Training fit and prediction agreement cannot establish independent accuracy.

### Before the talk

Rehearse with separate browser profiles. A shared profile and role count as one participant. A new device, a private window or clearing cookies can create another participant. One classroom shares the same eight missions. Votes and labels persist across restarts and rehearsals. Use a separate local test database if rehearsal answers should stay off the live projector. The host and student accounts have no access to the activity log. All signed-in participants receive the shared mission state including participant codes, votes and labels to update the maps and poll.

### Organizer access

Keep the `owner` account private. **Activity log** lists the latest 100 events and can refresh every ten seconds. **Download all · JSON** includes the last 30 days. The owner can also export the current shared labels. Timestamps in downloads use UTC. Steps follow the page numbering, and poll options A, B and C have stored values 0, 1 and 2.

The server records sign-ins, sign-outs, mission joins, votes, accepted label changes and exports. The browser reports page visits, controls, map gestures, selected layers, training results, media controls and errors. It retries while the page is open. A closed tab or long outage can lose unsent events. Activity excludes passwords, typed answers, precise personal locations, pointer trails and actions inside external sites or video frames. Third-party services may receive search requests or map coordinates when used. Inform participants before class.

The login session lasts 12 hours. The browser identifier lasts 30 days after login. Activity older than 30 days and mission records untouched for 30 days are excluded from new queries and removed on a subsequent successful login. Exports are independent copies. A hosted deployment can have a separate platform access gate. Verify that the intended audience can reach the classroom login before sharing.

## Run and test locally

With Node.js 22.13 or later, run these commands in this directory. No dependencies need to be installed.

```sh
node classroom.mjs init
node classroom.mjs
```

The first command generates three random passwords once in `~/.satellite-classroom/accounts.json`. Keep that file and `lab.sqlite` outside the repository. To isolate a rehearsal, set `CLASSROOM_DATA` to a fresh private directory for both commands. Open the printed loopback URL on the same computer. Local QR codes point to that computer's loopback address and will not work on other devices. Use an HTTPS deployment for remote access. Run `node --test` for the isolated server checks.

`classroom.mjs` uses SQLite and `backend.mjs`. The hosted worker calls the same request handler with a D1 database initialized from `schema.sql` and a secret `CLASSROOM_AUTH` JSON object mapping the three usernames to the lowercase SHA-256 digests of their randomly generated, high-entropy passwords. Never substitute short, memorable passwords or commit the secret. A change invalidates existing sessions and changes participant codes. The original `index.html`, historical branch previews and public source files remain independent of authenticated classroom access.

## Suggested sequence

- Begin with the animals and the wavelength ruler. Choose agriculture and open Measure. Vary red reflectance while holding near infrared fixed. Ask what happens when both double.
- Compare floodwater and the Dixie Fire. Inspect Before and After. For the scar, trace the western shore of Lake Almanor. Consider what else might lower NBR.
- Compare Landsat and PACE with the mantis shrimp. Ask what changes when a satellite measures more wavelengths.
- Choose the OpenET reveal, animate Hurricane Helene rainfall with IMERG, follow water storage on the GRACE-FO globe, or explore GEDI canopy heights. These four missions and PACE have polls and a single observation page. They skip optical processing and model training.
- End with Careers, then Advice. The final page can also be opened directly with #end/7.

## Data notes

Agriculture, flood and fire use the Sentinel-2 workflow. The scenes directory contains 512 × 512 Sentinel-2 L2A grids from Microsoft Planetary Computer. Each group of three bands is quantized to 8 bits after offset correction. Scene IDs and extents are in classroom-preview.html and lessons.js. The fire images use B12, B08 and B04 with the same stretch on both dates. Higher resolution zoom needs the network. In shared labeling, an enlarged base grid is shown if finer data are unavailable. All strokes map back to the base grid. Videos, supplementary sensors and the NASA archive need internet.

- [Tucker, 1979](https://ntrs.nasa.gov/citations/19790049033). The vegetation example illustrates a contribution to experimental validation of red and near-infrared combinations.
- [Lake Erie](https://science.nasa.gov/earth/earth-observatory/lake-erie-blooms-153282/) and [PACE OCI](https://science.nasa.gov/svs/one-year-of-pace-oci-chlorophyll/). Mantis shrimp photo by Cédric Péneau, resized, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), [original](https://commons.wikimedia.org/wiki/File:Odontodactylus_scyllarus_R%C3%A9union.jpg). Video by Deep Look.
- [NASA / Ross Walter](https://science.nasa.gov/mission/landsat/news/satellites-reveal-the-thirst-of-fields-and-forests/) provided the July 2026 OpenET map and the July 22 natural-color reference. NDVI was computed from USGS Landsat 8 LC08_L2SP_023039_20260722_02_T1 red and NIR bands using quantized reflectance. The reference and satellite images were matched with SIFT and an affine transform. Markers show approximate 12 × 12 display-pixel neighborhoods, not parcel averages. The color comparison is qualitative. Monthly ET includes contributions from rainfall and stored moisture.
- [NASA GIBS](https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetCapabilities&VERSION=1.3.0) provides the preloaded map images. The app reads color intervals from the original PNGs using the associated GIBS v1.3 legends in scales.js. Taps show the interval on the displayed map, with no extra measurement precision implied. Geographic images are in EPSG:4326, with west, south, east, north bounds below. Blue Marble provides geographic context.
- GRACE_Tellus_Liquid_Water_Equivalent_Thickness_Mascon_CRI covers January 2020 through December 2021 at 720 × 360 globally. The draggable globe uses an inverse orthographic projection and a [Natural Earth land mask](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/). The display grid is finer than the effective resolution of these regional estimates. [JPL GRACE](https://grace.jpl.nasa.gov/data/get-data/jpl_global_mascons/) maps mass changes relative to the 2004–09 mean, including water in soil, rivers, snow and ice. Groundwater requires accounting for the other stores. [Historical animation](https://svs.gsfc.nasa.gov/4415/) from NASA SVS.
- GEDI_ISS_L3_Canopy_Height_Mean_RH100_201904-202303 covers the Chesapeake region (−79,37,−75,41), northern California and Oregon (−125,39,−121,43), and the Amazon (−65,−5,−61,−1). These are gridded lidar summaries. Filtering dims low values and preserves missing areas. [Goddard video](https://svs.gsfc.nasa.gov/4950/) from NASA SVS.
- IMERG_Precipitation_Rate_30min covers Hurricane Helene (−95,18,−73,40) on September 26–27, 2024, with 19 half-hour rate maps sampled two hours apart from 00:00 UTC to 12:00 UTC the next day. Do not sum the sampled frames for accumulation.
- OCI_PACE_Chlorophyll_a and OCI_PACE_True_Color cover Lake Erie (−84,40.5,−78,43.5) on August 9, 13 and 26, 2024. The separate Landsat 9 image shows the western basin on August 13. Chlorophyll alone cannot establish toxin levels.
- QR Code Generator for JavaScript by Kazuhiko Arase, MIT license, version 1.4.4. See qr.js and QR-LICENSE.txt.
