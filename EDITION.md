# Satellite Lab · Classroom edition

**Try this opening with the room.** Let the Earth move for a few seconds with the login controls hidden. Ask “If I gave you this view for one orbit, what would you look for?” Follow the ray through the eye, the camera and the satellite. Then show the circles in Nebraska. Let someone pick a field before sliding the infrared image across it. Save the view. Come back to that prediction at the end.

This guide follows the protected classroom on the `geoclub-classroom-v2` branch. [Run a rehearsal or set up a class](CLASSROOM.md). The original public demo in `index.html` is unchanged.

## From the first orbit to a question

| Section | What changed | Try it with students |
| --- | --- | --- |
| Sign-in | The ISS film fills the window behind the form. Added a night pass, retained Sunrise and the four-image gallery, and added a way to hide the controls. The poster works with reduced motion. | Hide the form for the opening question. Press Escape to bring it back. |
| First look | Three comparisons with full-image pointer capture and touch dragging use the same imagery as the missions. Keyboard arrows also work on the sliders. | Compare Nebraska fields in two kinds of light. Switch to Sindh or Lake Almanor to compare two dates. |
| Animal vision and waves | Kept the animal photos and wavelength control. The wave stays still as its length changes. Moved the eye, camera and satellite diagrams ahead of the first comparison. The wavelength drawing also responds to a direct drag. | Ask what a human eye would miss in the flower or hand photo. |
| Mission chooser | Separated three mapping missions from seven short observation missions. The NASA archive and local search remain optional. Phone users can jump to a step. | Pick one mission from each group for a short visit. |
| Measure | Compton Tucker’s grass measurements lead into an experiment with red and near-infrared light. Added separate sliders, a brightness switch, a reset and a message for zero signal. | Halve both readings. Why do 50 and 10 give the same NDVI as 25 and 5? Both yield 0.67. |
| Polls | Ten questions with dedicated QR links. A scan opens voting first. The large screen groups one dot per vote over each option. Open QR codes to display, copy or print all 16 invitations. | Ask for predictions before opening the evidence. Let students change their votes. |

## Ten investigations

Sample values below are rounded readings from the bundled classroom grids. They describe the marked spots. A field visit or independent measurements can help test the interpretation.

| Mission | What students can do now | Question to leave open |
| --- | --- | --- |
| 1 · Nebraska farms | Compare two marked circles, their reflected light and their vegetation scores. NDVI is about 0.88 at one spot and 0.16 at the other. Move the cutoff to see the area estimate change. | Could rain also explain green leaves? |
| 2 · Flooding in Sindh | Compare June and September. Read green and shortwave infrared at the floodplain and western edge. The later water scores (MNDWI) are about 0.81 and −0.49. | How could shadows or muddy soil fool the map? |
| 3 · Dixie Fire | Compare the same slopes near Lake Almanor before and after the fire. Follow the change in shortwave infrared and the normalized burn ratio (NBR). | Could one low score tell you when a fire happened? |
| 4 · PACE and Lake Erie | Compare the mantis shrimp’s vision with a satellite’s wavelength channels. Compare Landsat and PACE over Lake Erie. Turn display channels on and off over the Mississippi plume, Chesapeake or a cloud scene. Match a visible-light pixel to its shortwave infrared composite. Missing readings are identified. | What would a water sample tell you about toxins that the map cannot? |
| 5 · OpenET | Magnify two green patches in Louisiana and slide between a single day’s vegetation image and monthly evapotranspiration. Adjust water depth and land area to estimate volume. | How much water returned to the atmosphere? What else would you need to estimate pumping? |
| 6 · IMERG | Follow Hurricane Helene across 19 selected frames. Use the bars to jump between half-hour rain rates near Tallahassee and Atlanta. Gaps matter when computing totals. | Did both cities see their heaviest rain at the same time? |
| 7 · LHASA | Follow five NASA hazard maps during Hurricane Melissa in Jamaica. Apply the same hypothetical rainfall to Kingston and Montego Bay and compare each with its own 99th percentile. | Why would a high model score prompt a closer look? What else would local officials need to issue a warning? |
| 8 · Maryland drought | Compare USDA rainfall and soil moisture conditions with four archived U.S. Drought Monitor maps from fall 2024. Switch between seven and 28 days. Open the original map to see who drew it. | Could a rainy week leave the entire state in drought? |
| 9 · GRACE-FO | Rotate the globe, choose a region and compare 24 monthly departures from average water storage over 2020–21. The chart distinguishes positive and negative values. | How could we separate groundwater from snow, soil moisture and surface water? |
| 10 · GEDI | Compare regional photos and a brighter height scale. Try the 35 m Pacific coast challenge and inspect the Amazon ground tracks. A missing pixel cannot tell you how many passes occurred. Set a height cutoff and compare shares of mapped pixels in the Chesapeake, Pacific coast and Amazon regions. | Does changing the height cutoff change the regional ranking? |

The seven short investigations go from a prediction to the relevant observation. They skip unrelated optical indices, labeling and model training. OpenET keeps the greenness comparison because it sets up the question about water use.

## Working together and wrapping up

| Section | Changes and teaching notes |
| --- | --- |
| Labeling and models | A live count under the map shows who has painted. Inspect overlaps to see where the class agrees or splits. A tied pixel stays out of pooled training until a unique winner emerges. Keep the shared class map, compare one student with the pooled class, and try equal sample counts. Added confirmation before clearing work. Separate training fit, agreement on withheld pixels and independent accuracy. |
| Careers | Follow five photographs from a question to an instrument, launch, observations and an answer that leads to another question. Choose any of 14 jobs to highlight its roles. Try Geospatial data scientist or Hydroclimate scientist to follow the same person through Ask and Answer. Students can type a question of their own. |
| Four things I would tell you | Kept this as the last page. Shortened the stories, added links to each and connected the extra step to Ehsan’s ResearchGate exchange, his desk in Perugia and six months in Italy. Return to the student’s own question. |
| Your views | **Keep this view** saves one image per mission in the open page. Save again to replace it. Open **Advice → Your views** to remove a snapshot or print a PDF with the question and map credits. Save before reloading or closing the page. |
| Privacy and access | The server can record which control was used. The question and saved images stay in the page. Shared labels and votes remain visible to signed-in participants. Only the owner manages passes and exports activity. [Read the retention and access details](CLASSROOM.md). |

## Opening film

The first frame comes from about **13.7 seconds** into NASA’s [Balearic Sea to Lake Turkana](https://eol.jsc.nasa.gov/BeyondThePhotography/CrewEarthObservationsVideos/#BalearicSea-LakeTurkana_2018-03) sequence. The curve of Earth runs above the headline and the coast lights sit clear of the form on wide screens. The film uses portions around 9.91–15.78 and 20.82–26.83 seconds, slowed, cropped, color adjusted and blended into a silent loop. The **Sunrise** switch plays the earlier night-to-day film.

Credit goes to the Earth Science and Remote Sensing Unit, NASA Johnson Space Center. See [NASA media guidance](https://www.nasa.gov/nasa-brand-center/images-and-media/). The lab links directly to [Sen Live](https://www.sen.com/live). No Sen frames are included. [Sen’s standard terms](https://www.sen.com/terms-of-use) limit viewing and sharing. Obtain permission covering edited website use before substituting footage from that feed.

## Rehearsal checks

The automated server suite exercises 50 simultaneous votes, changes and retries, individual and shared passes, expiry, revocation, restarts, activity privacy and access to both films. A separate Chromium rehearsal used two guests and a presenter for voting and shared maps. The downloadable rehearsal copy is for one browser and accepts no classroom credentials. Its optional sample participants demonstrate a tie and a resolution on the local computer. It includes the ten core missions and both films. External videos, town search and additional online imagery depend on network access.

For a real class, use the protected server and test the public HTTPS address from the school network. A GitHub Pages branch switch alone cannot run the classroom server.
