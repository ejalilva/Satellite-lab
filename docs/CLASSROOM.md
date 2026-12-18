# Borrow a satellite · GeoClub

## Try the protected classroom on your computer

From the repository root with Node.js 22.13 or newer, run `node start.mjs`. Keep Terminal private. It shows the address and a username and password for each role. On a Mac it also opens the lab. Choose **Staff sign-in**, enter `owner` and the owner's password, then open **Invite people**. Test a password in a separate private browser window. Press Control+C in Terminal to stop the rehearsal. This launcher stores private test data in `~/.satellite-lab-server-test` and only listens on this computer.

## Test with a phone and computer

Use a **trusted private Wi-Fi network** that allows your devices to talk to each other. This disposable HTTP rehearsal is for your own devices. Use the HTTPS classroom for a real class, remote participants, school networks or sensitive data.

1. Download the [classroom branch ZIP](https://github.com/ejalilva/Satellite-lab/archive/refs/heads/main.zip), extract it and open a terminal in the extracted folder. Run `node rehearse.mjs`. If the computer lists multiple adapters, choose the command for its private Wi-Fi address. To use only separate browser profiles on one computer run `node rehearse.mjs --local`.
2. Open **Presenter** on the computer. Select **Staff sign-in** and use the host login printed in the terminal. Guest access is separate. Keep the terminal off the projector. Each run uses fresh credentials and an in-memory database, expires in one hour and discards the session on Control+C. Regular classroom data stays separate.
3. Choose **More → QR codes**. Pick a poll, then **Present poll**. Scan the code with a phone and use the **Guest pass** printed in the terminal. A second browser profile can join at the **Guests** address. Votes add dots. Changing a vote moves its dot. Scan each new code to open that question. Changing the projector does not navigate the phones automatically.
4. Choose **Label · Which fields might be irrigated?** in the code picker. Open the activity on the PC. Use **Show map QR** to invite the phone to the same map. The computer and phone can both paint. Use the same zoom and a landmark west of the reserved strip. A voter who has not painted does not count as a contributor.
5. With **Whole class** selected, paint part of a field as crops on the PC. Label the same spot water on the phone. **Inspect overlaps → Find a tie** shows what both people painted. A third profile can break the tie by matching either label. The readout gives each label one vote per participant per pixel. A new stroke by the same participant replaces their previous label on that pixel. Agreement contributes a single training pixel. A tied top count contributes none. With three or more classes, the unique highest count wins even without an absolute majority.
6. **Contributors** counts participant identities with at least one saved mark in this mission, including marks that conflict. An unfinished local stroke can appear on its own device before it reaches the server. Wait for **Live**. Closing the browser keeps existing contributions. Erasing a participant's last mark removes them from the count. The map refreshes about once per second in active tabs. A background tab polls less often.

If the phone cannot join, check that both devices are on the same network and the QR address is the private Wi-Fi address. School Wi-Fi can isolate clients. Never forward a rehearsal port to the internet. For a second-device fallback, open the guest address in a separate profile on the same computer.

## Share temporary access

Sign in as owner and choose **Invite people → Create code**. The default four-digit group code lasts two hours. Choose a short duration and revoke it under **Manage codes** when finished. Codes are easy to guess. Use this classroom for non-sensitive demonstration data only. Staff passwords stay separate.

- Only the owner can create or revoke guest passwords. Choose **One sign-in** for a single sign-in or **Group** to let multiple people join with the same password. Pick 15 minutes, 1 hour, 2 hours, 1 day or 7 days. The clock starts when the password is created.
- Copy the password while it is visible. Closing the dialog clears the displayed password. Share it privately, separately from the classroom URL. Guests only need the password. They can vote and label maps with student permissions.
- A one-use password is spent on a successful sign-in. Refreshing the page keeps the session. Signing out ends it. **Revoke** ends access on all devices using that password. Sessions end at expiry or after 12 hours, whichever comes first. The shared option lets anyone with that password join until expiry or revocation.
- For presenter controls, use a separate `host` account. Keep the owner account, guest management dialog and logs off the projector.

## Host a class

For remote sessions see the [Render setup and shutdown guide](RENDER.md). An owner can share a direct link from **Invite people → Copy link**. Testers can skip the poll.

1. Use the HTTPS classroom link supplied by the organizer. Choose **Staff sign-in** and use the `host` account on the projector. Have participants join with the temporary class password. Sign out after the session.
2. Choose a mission. Select **Present results** to display the question, QR code and poll. Each submitted answer adds one dot to its option. Changing the answer moves that dot. Counts and percentages update as submissions arrive. Anyone signed in can vote, including the presenter.
3. Scan the QR code on a second device. It opens the same question after sign-in. The link contains the mission and step, plus a vote shortcut for polls. No password is encoded. For example, `#fire/1/vote` opens the wildfire poll and `#fire/4` opens the labeling map.
4. In agriculture, flood or wildfire, choose **Train AI together**. Wait for **Live**. Paint at least two classes per student. Choose **+ Zoom in** and tap a location. The eastern quarter is reserved for comparing predictions. Wait for **Saving…** to finish before leaving the page.
5. Compare a single student's labels with the pooled class. The baseline student is included in the pool. Use equal counts to control sample size. Training fit and prediction agreement cannot establish independent accuracy.

### Before the talk

Rehearse with separate browser profiles. A shared profile and role count as one participant. A new device, a private window or clearing cookies can create another participant. One classroom shares the same ten missions. Votes and labels persist across restarts and rehearsals. Use a separate local test database if rehearsal answers should stay off the live projector. The host and student accounts have no access to the activity log. All signed-in participants receive the shared mission state including participant codes, votes and labels to update the maps and poll.

### Organizer access

Keep the `owner` account private. **More → Activity log** lists the latest 100 events and can refresh every ten seconds. **Download all · JSON** includes the last 30 days. The owner can also export the current shared labels. Timestamps in downloads use UTC. Steps follow the page numbering, and poll options A, B and C have stored values 0, 1 and 2.

The server records sign-ins, sign-outs, mission joins, votes, accepted label changes and exports. The browser reports page visits, controls, map gestures, selected layers, training results, media controls and errors. It retries while the page is open. A closed tab or long outage can lose unsent events. Activity excludes passwords, typed answers, precise personal locations, pointer trails and actions inside external sites or video frames. Third-party services may receive search requests or map coordinates when used. Inform participants before class.

The maximum login session is 12 hours. The browser identifier lasts 30 days after login. Activity older than 30 days and mission records untouched for 30 days are excluded from new queries and removed on a subsequent successful login. Exports are independent copies. A hosted deployment can have a separate platform access gate. Verify that the intended audience can reach the classroom login before sharing.

## Manual server setup

With Node.js 22.13 or later, run these commands in this directory. No dependencies need to be installed.

```sh
node classroom.mjs init
node classroom.mjs
```

The first command generates three random passwords once in `~/.satellite-classroom/accounts.json`. Keep that file and `lab.sqlite` outside the repository. To isolate a rehearsal, set `CLASSROOM_DATA` to a fresh private directory for both commands. Open the printed loopback URL on the same computer. Local QR codes point to that computer's loopback address and will not work on other devices. Use an HTTPS deployment for remote access. Run `node --test` for the isolated server checks.

`classroom.mjs` uses SQLite and `server/backend.mjs`. The hosted worker calls the same request handler with a D1 database initialized from `server/schema.sql` and a secret `CLASSROOM_AUTH` JSON object mapping the three usernames to the lowercase SHA-256 digests of their randomly generated, high-entropy passwords. Never substitute short, memorable passwords or commit the secret. A change invalidates existing sessions and changes participant codes. The original `index.html`, historical branch previews and public source files remain independent of authenticated classroom access.

## Link from a personal site

Copy the entire [animated button](../extras/satellite-lab-button.html) into your page to open the GitHub Pages demo. To point it at a hosted classroom, replace the demo URL with that classroom’s HTTPS address. The animation is inline SVG and CSS. It needs no background video, credentials, or external scripts. It repeats every ten seconds and respects reduced motion.

**Request a temporary password** opens a draft addressed to the contact listed on [Ehsan’s website](https://www.ehsanjalilvand.com/home). To change the recipient, edit the `mailto:` link in `app/login.html`. The organizer decides who receives a password and issues it in **Invite people**.

The Node service checks sessions on the server before serving lessons, classroom data or participant tools. Serve the app through that handler only. The original static demo, repository source and example data are public. Keep private material outside the public repository and use a private origin for restricted content.

Keep the existing GitHub Pages website. Link its Satellite Lab menu item to a separate HTTPS service, for example `lab.ehsanjalilvand.com`. Register that hostname with the Node.js host, then set the `lab` DNS record to the destination it provides. The name is an example until the deployment and DNS are configured. Changing a GitHub Pages publishing branch alone cannot run the server. The public repository and static demos are still readable.

Run one instance of `node classroom.mjs` behind HTTPS with `CLASSROOM_HTTPS=1`, the provider's `PORT`, and `CLASSROOM_DATA` on a private persistent volume outside the source directory. Set `HOST=0.0.0.0` only if the host requires it behind its proxy. Block direct public HTTP access to the application port. The server expects the root of its own hostname. Use the same volume when initializing accounts once in a private shell with `node classroom.mjs init`, or supply the high-entropy credential digests via the host's secret store. Never use `start.mjs` on a public host because it prints local credentials.

Before distributing access, test from a second device on the public HTTPS URL. Confirm that a signed-out device sees the sign-in page, a guest can vote and the presenter sees a dot, a revoked guest loses access, and state survives a server restart.

## Suggested sequence

- Start with the Nebraska image. Ask which circles are growing plants. Slide across the same fields to reveal near infrared. Try the animal photos and the wavelength ruler.
- Choose agriculture and open Measure. Vary red reflectance while holding near infrared fixed. Predict the new NDVI before pressing **Halve the light**. Ask what would happen if a satellite received no light in either band.
- Compare floodwater and the Dixie Fire. Inspect Before and After. For the scar, trace the western shore of Lake Almanor. Consider what else might lower NBR.
- Compare Landsat and PACE with the mantis shrimp. Ask what changes when a satellite measures more wavelengths.
- Choose the OpenET reveal, animate Hurricane Helene rainfall with IMERG, follow water storage on the GRACE-FO globe, or explore GEDI canopy heights. Jump from IMERG to a Jamaica landslide nowcast or a Maryland drought timeline. These six missions and PACE have polls and a single observation page. They skip optical processing and model training.
- Use **Keep this view** to bring a map to the discussion. Each of the ten missions has one slot. A new snapshot replaces the old one for that mission. The student's question and snapshots stay in the open page and disappear on reload. Use **Advice → Your views** to print or save a PDF first.
- In Careers, follow a farmer’s question through the five stages. Select a job to highlight where that person contributes. Ask the next question to complete the loop. End with Advice. The final page can also be opened directly with #end/7.

## Data notes

Agriculture, flood and fire use the Sentinel-2 workflow. The scenes directory contains 512 × 512 Sentinel-2 L2A grids from Microsoft Planetary Computer. Each group of three bands is quantized to 8 bits after offset correction. Scene IDs and extents are in classroom-preview.html and lessons.js. The fire images use B12, B08 and B04 with the same stretch on both dates. Higher resolution zoom needs the network. In shared labeling, an enlarged base grid is shown if finer data are unavailable. All strokes map back to the base grid. The ISS video and career photos are bundled. External talks, supplementary sensors and the NASA archive need internet.

- ISS film courtesy of the Earth Science and Remote Sensing Unit, NASA Johnson Space Center. [Balearic Sea to Lake Turkana, Expedition 53, December 6, 2017](https://eol.jsc.nasa.gov/videos/crewearthobservationsvideos/WesternEurope.htm#:~:text=Balearic%20Sea%20to%20Lake%20Turkana). See [the edit notes and gallery credits](EDITION.md#opening-film).
- Career photos from USDA Agricultural Research Service, NASA and USGS. Open **About these photos** below the job buttons for individual credits and original links. Ehsan Jalilvand’s [journey](https://ehsanjalilvand.com/journey.html), [Perugia photo](https://ehsanjalilvand.com/gallery.html) and [NASA interview](https://science.gsfc.nasa.gov/600/ECSS/spotlight/Ehsan-Jalilvand/) inform the final page.
- [Tucker, 1979](https://ntrs.nasa.gov/citations/19790049033). The vegetation example illustrates a contribution to experimental validation of red and near-infrared combinations.
- [Lake Erie](https://science.nasa.gov/earth/earth-observatory/lake-erie-blooms-153282/) and [PACE OCI](https://science.nasa.gov/svs/one-year-of-pace-oci-chlorophyll/). Mantis shrimp photo by Cédric Péneau, resized, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), [original](https://commons.wikimedia.org/wiki/File:Odontodactylus_scyllarus_R%C3%A9union.jpg). Video by Deep Look.
- [OpenET SSEBop](https://github.com/Open-ET/openet-ssebop/blob/3e03b05765e0d49c692f0901977be6989fdf98bd/examples/collection_overpass.ipynb) supplies the Sacramento Valley NDVI and ET map colors for the available July 3, 11, 19 and 27, 2018 Landsat observations. Run `python tools/build-et-pair.py collection_overpass.ipynb` against that revision to recreate the two-channel comparison plus residual mask under the [Apache license](../licenses/openet-ssebop.txt). Sampling uses approximate local medians of encoded colors over a 5 × 5 window. The bars show greenness and estimated daily ET on different scales. Values are limited by the published palettes, spatial averaging and rounding. The earlier Louisiana imagery remains in the archive.
- The second map shows [USGS Collection 2 surface temperature](https://www.usgs.gov/landsat-missions/landsat-collection-2-surface-temperature) from the same dates and path/row 044/033. Run `python tools/build-et-temperature.py` to reproduce the map. The default layer averages the available clear overpasses. Select July 3 or July 19 for Landsat 8 alone. ET and NDVI stay fixed as overpass means. The two maps share the 768 × 385 preview grid. Surface temperature is an input to SSEBop, so the comparison illustrates a physical process and cannot independently validate the model.
- The [Utah case study](price-river.md) uses the [Upper Colorado River Commission 2023 pilot report](https://www.ucrcommission.com/wp-content/uploads/2024/06/2023_SCPP_Report_June2024.pdf#page=19), Table 7. The Utah team used OpenET eeMETRIC for comparison against nearby reference fields. The California activity uses SSEBop.
- The lesson headers link to the source of each photograph or illustration. The GRACE animation is an original schematic with exaggerated changes in separation. The [USGS High Plains boundary](https://www.usgs.gov/media/images/high-plains-aquifer) shows the aquifer system. The Ogallala, Nebraska pin samples a regional signal centered near the farm scene.
- [NASA GIBS](https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetCapabilities&VERSION=1.3.0) provides the preloaded map images. The app reads color intervals from the original PNGs using the associated GIBS v1.3 legends in scales.js. Taps show the interval on the displayed map, with no extra measurement precision implied. Geographic images are in EPSG:4326, with west, south, east, north bounds below. Blue Marble provides geographic context.
- GRACE_Tellus_Liquid_Water_Equivalent_Thickness_Mascon_CRI covers January 2020 through December 2021 at 720 × 360 globally. The draggable globe uses an inverse orthographic projection and a [Natural Earth land mask](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/). The display grid is finer than the effective resolution of these regional estimates. [JPL GRACE](https://grace.jpl.nasa.gov/data/get-data/jpl_global_mascons/) maps mass changes relative to the 2004–09 mean, including water in soil, rivers, snow and ice. Groundwater requires accounting for the other stores. [Historical animation](https://svs.gsfc.nasa.gov/4415/) from NASA SVS.
- GEDI_ISS_L3_Canopy_Height_Mean_RH100_201904-202303 covers the Chesapeake region (−79,37,−75,41), northern California and Oregon (−125,39,−121,43), and the Amazon (−65,−5,−61,−1). These are gridded lidar summaries. Filtering dims low values and preserves missing areas. [Goddard video](https://svs.gsfc.nasa.gov/4950/) from NASA SVS.
- IMERG_Precipitation_Rate_30min covers Hurricane Helene (−95,18,−73,40) on September 26–27, 2024, with 19 half-hour rate maps sampled two hours apart from 00:00 UTC to 12:00 UTC the next day. Do not sum the sampled frames for accumulation.
- OCI_PACE_Chlorophyll_a and OCI_PACE_True_Color cover Lake Erie (−84,40.5,−78,43.5) on August 9, 13 and 26, 2024. The separate Landsat 9 image shows the western basin on August 13. Chlorophyll alone cannot establish toxin levels.
- QR Code Generator for JavaScript by Kazuhiko Arase, MIT license, version 1.4.4. See qr.js and QR-LICENSE.txt.

### Additional sources and interpretation

- [NASA LHASA archive](https://portal.nccs.nasa.gov/datashare/landslides/nrt/hazard/tif/) and [model](https://github.com/nasa/LHASA). Jamaica frames use 26, 27, 28 and 29 October 2025 at 06 UTC plus 28 October at 18 UTC. The orange and red cutoff is a classroom display choice. The rain slider is hypothetical and does not rerun the model or issue a warning.
- Maryland weekly maps are the unmodified [U.S. Drought Monitor](https://droughtmonitor.unl.edu/) originals for October 8 and November 5, 19 and 26, 2024. Weather and soil conditions come from [USDA NASS Maryland](https://www.nass.usda.gov/Statistics_by_State/Maryland/Publications/Crop_Progress_&_Condition/). The soil values describe reported agricultural conditions. They are separate from satellite retrievals.
- The U.S. Drought Monitor is jointly produced by the National Drought Mitigation Center at the University of Nebraska-Lincoln, the U.S. Department of Agriculture, the National Oceanic and Atmospheric Administration and NASA. Maps courtesy of NDMC, via https://droughtmonitor.unl.edu.
- [PACE First Light Gallery](https://svs.gsfc.nasa.gov/31282/) · NASA, J. Knuble and A. Sayer. The color mixer samples display levels in the published pictures. It never presents them as raw radiances.
- GEDI regional photos and licenses are under **What do the gaps tell us?** The gridded data describe sampled canopy heights. A coast redwood photograph illustrates the region. The map does not identify tree species.

## Review copies

[Host review](REVIEW.md) is a downloadable individual preview. It opens locally and loads images over the internet from a fixed public revision. Its separate password unlocks the bundled lesson code on the reviewer's device. It grants no access to the classroom. A downloaded review copy has no expiry or remote revocation. Keep its key separate. The source project and imagery remain public.

Build an offline, password-free fieldbook from the checkout with `python3 tools/build_tour.py`. Share this only as a rehearsal file. To create a new review snapshot, first commit and push any media and classroom changes. Run `python3 tools/build_review.py` with the Python cryptography package installed. This overwrites the review ZIP, pins images to the current commit and prints a new review password once. Do not commit the password. Previously downloaded copies retain their old keys. The server uses neither generated file.
