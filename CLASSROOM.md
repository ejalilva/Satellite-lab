# Borrow a satellite · GeoClub

## Start a shared class

1. Unzip the project. In its folder, run `node classroom.mjs` with Node.js 20 or newer. No npm install is needed.
2. On the projector, open the printed Wi-Fi URL, for example `http://192.168.1.20:8080/`. Keep the terminal open. The local test address works on that computer only.
3. Choose a mission. Have students scan the question QR to vote, then reveal the explanation. In agriculture, flood or wildfire, choose **Train AI together** and have students scan the map QR or open the same activity on their phone.
4. Paint at least two classes per student. Use **+ Zoom in**, then tap a location. The rightmost quarter is reserved for comparing predictions. Select one student's labels and compare with the pooled class. The baseline student is included in the pool. Use equal counts to control sample size. Training fit and agreement do not establish accuracy.
5. Export labels before closing the server. Stop it with Ctrl+C. Restart for a new class.

Use a trusted network that permits devices to reach the presenter's computer. If school Wi-Fi blocks peer connections, use an approved local network that allows them. Test a phone first. The server listens on all interfaces. Anyone who can reach its root can join. Do not put it on the public internet. It collects no names. Each browser profile uses a random key and resumes its labels when it rejoins the same running room. A shared profile counts as one student. Data lives in memory until shutdown. Each mission has separate votes and maps. Students can change votes, see other labels and export the combined data.

Serving classroom-preview.html on a static host without the server gives browser-only practice. GitHub Pages cannot run classroom.mjs. The original index.html is independent. Use two separate browser profiles on the live server to rehearse. Deep links use #fire/1 for a question and #fire/4 for a map. Keep the room query string.

## Suggested sequence

- Begin with the animals and the wavelength ruler. Choose agriculture and open Measure. Vary red reflectance while holding near infrared fixed. Ask what happens when both double.
- Compare floodwater and the Dixie Fire. Inspect Before and After. For the scar, trace the western shore of Lake Almanor. Consider what else might lower NBR.
- Compare Landsat and PACE with the mantis shrimp. Ask what changes when a satellite measures more wavelengths.
- Choose the OpenET reveal, animate Hurricane Helene rainfall with IMERG, follow water storage on the GRACE-FO globe, or explore GEDI canopy heights. These four missions and PACE have polls and a single observation page. They skip optical processing and model training.
- End with Careers, then Advice. The final page can also be opened directly with #end/7.

## Data notes

Agriculture, flood and fire use the Sentinel-2 workflow. The scenes directory contains 512 × 512 Sentinel-2 L2A grids from Microsoft Planetary Computer. Each group of three bands is quantized to 8 bits after offset correction. Scene IDs and extents are in classroom-preview.html and lessons.js. The fire images use B12, B08 and B04 with the same stretch on both dates. Higher resolution zoom needs the network. In shared labeling, an enlarged base grid is shown if finer data are unavailable. All strokes map back to the base grid. Videos, opening photos, supplementary sensors and the NASA archive need internet.

- [Tucker, 1979](https://ntrs.nasa.gov/citations/19790049033). The vegetation example illustrates a contribution to experimental validation of red and near-infrared combinations.
- [Lake Erie](https://science.nasa.gov/earth/earth-observatory/lake-erie-blooms-153282/) and [PACE OCI](https://science.nasa.gov/svs/one-year-of-pace-oci-chlorophyll/). Mantis shrimp photo by Cédric Péneau, resized, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), [original](https://commons.wikimedia.org/wiki/File:Odontodactylus_scyllarus_R%C3%A9union.jpg). Video by Deep Look.
- [NASA / Ross Walter](https://science.nasa.gov/mission/landsat/news/satellites-reveal-the-thirst-of-fields-and-forests/) provided the July 2026 OpenET map and the July 22 natural-color reference. NDVI was computed from USGS Landsat 8 LC08_L2SP_023039_20260722_02_T1 red and NIR bands using quantized reflectance. The reference and satellite images were matched with SIFT and an affine transform. Markers show approximate 12 × 12 display-pixel neighborhoods, not parcel averages. The color comparison is qualitative. Monthly ET includes contributions from rainfall and stored moisture.
- [NASA GIBS](https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetCapabilities&VERSION=1.3.0) provides the preloaded map images. The app reads color intervals from the original PNGs using the associated GIBS v1.3 legends in scales.js. Taps show the interval on the displayed map, with no extra measurement precision implied. Geographic images are in EPSG:4326, with west, south, east, north bounds below. Blue Marble provides geographic context.
- GRACE_Tellus_Liquid_Water_Equivalent_Thickness_Mascon_CRI covers January 2020 through December 2021 at 720 × 360 globally. The draggable globe uses an inverse orthographic projection and a [Natural Earth land mask](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/). The display grid is finer than the effective resolution of these regional estimates. [JPL GRACE](https://grace.jpl.nasa.gov/data/get-data/jpl_global_mascons/) maps mass changes relative to the 2004–09 mean, including water in soil, rivers, snow and ice. Groundwater requires accounting for the other stores. [Historical animation](https://svs.gsfc.nasa.gov/4415/) from NASA SVS.
- GEDI_ISS_L3_Canopy_Height_Mean_RH100_201904-202303 covers the Chesapeake region (−79,37,−75,41), northern California and Oregon (−125,39,−121,43), and the Amazon (−65,−5,−61,−1). These are gridded lidar summaries. Filtering dims low values and preserves missing areas. [Goddard video](https://svs.gsfc.nasa.gov/4950/) from NASA SVS.
- IMERG_Precipitation_Rate_30min covers Hurricane Helene (−95,18,−73,40) on September 26–27, 2024, with 19 half-hour rate maps sampled two hours apart from 00:00 UTC to 12:00 UTC the next day. Do not sum the sampled frames for accumulation.
- OCI_PACE_Chlorophyll_a and OCI_PACE_True_Color cover Lake Erie (−84,40.5,−78,43.5) on August 9, 13 and 26, 2024. The separate Landsat 9 image shows the western basin on August 13. Chlorophyll alone cannot establish toxin levels.
- QR Code Generator for JavaScript by Kazuhiko Arase, MIT license, version 1.4.4. See qr.js and QR-LICENSE.txt.
