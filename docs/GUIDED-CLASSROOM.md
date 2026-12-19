# Rehearse a guided Satellite Lab class

The Node classroom supports one live lesson at a time. All signed-in classroom participants on that service can join the current lesson. Use the owner account to issue access codes. The host and owner can both guide a lesson. The individual GitHub Pages demo runs separately.

## Before students arrive

1. Run the classroom from this branch with Node 24. For a local rehearsal, use `node start.mjs` or `node rehearse.mjs` for a phone on trusted Wi-Fi. The Node launcher creates the new tables on startup and leaves earlier data in place.
2. Sign in as owner. Open the main page on the projector. **Presenter controls** opens a private tab. Alternatively, open `/?presenter=1` on a second signed-in device. Share only the main window. On a second device that needs to sign in, use the same classroom origin. Keep staff credentials off the projector.
3. Choose **Guide class** on the opening page, or choose **Opening poll** and **Start class** in the console. Do this **before** sharing the code. Each start creates a separate space for polls, labels and device counts. Starting a lesson after students voted independently will give them a fresh poll.
4. Open **Invite people**, create a group code, and share the link or QR and the four digits. Test from a separate browser profile with the student code. A second tab in the same profile shares your sign-in.

## During class

- **Follow me** sends activity changes from the projector. Students can still navigate without a blocking screen. **Bring everyone here** resends the current activity. Use **Rejoin class** to recover on one device.
- **Explore** releases students for independent work. Choose a duration or no limit. A timed exploration returns everyone to the guided checkpoint. Press **Follow me** on the projector to gather everyone at its current page instead.
- **Spotlight** shares the optical map location, zoom, supported color bands, before or after date, and index settings on steps 1–4. Individual predictions and drawings stay local to the current activity. Guided zoom enlarges the classroom pixels without adding spatial detail. Personal location searches stay off the shared display.
- **Help** sends one private signal per device. Clear the signals when resolved. Counts are device reports. A hidden tab or a device quiet for 18 seconds is shown separately. Devices can be asleep or disconnected. A device count cannot measure attention.
- **Offer still image** requests a view-only fallback for a stalled classroom map. The browser also attempts a still image after eight seconds or a failed load. The photo must be available. Training requires the original numeric bands. If the network fails entirely, work from the projector.
- **End guided class** returns everyone to independent browsing. It does not revoke access codes. Revoke the group code in **Invite people** to end those sessions. A guide expires after 12 hours at most.

## Polls

1. Take an individual vote. Students may change their own answer while the round is open. The classroom shows the response count. Presenter practice votes do not count.
2. Choose **Close & discuss**. Ask students to explain their reasoning to a neighbor while the distribution stays private.
3. Choose **Open second vote**, then **Close & reveal**. Both distributions appear. For a quick question, reveal directly after round one.
4. **New poll** starts the question over. The owner activity export retains pseudonymous events. Avoid promising that no records exist. No names or individual vote histories are shown to the class.

## Where on the spectrum?

Start the guided class before students join. From the opening poll, choose **Start spectrum game** on the console. You can also start it beside the wavelength slider on the projector. Outside a guided class, **Play the spectrum game** offers individual practice without submitting votes.

1. Ask “How many kinds of waves have you used just to answer a poll?” Start with the phone screen, then keep the same phone and ask how the vote reaches the router.
2. Give everyone time to choose a band. Only the presenter console shows the distribution during voting. Use **Close & discuss** and a second vote when the room splits, or **Close & reveal** for a quick answer. Each dot shows one final vote for this question. The band widths are schematic.
3. Use **Next question** to move the class together. Pause after the remote and warm skin. Ask why a camera for one might miss the other. For a short version, jump to **Soil moisture** in the activity list after those first four examples. The other examples cover a 5G call, reheating food and sunburn.
4. Choose **Show recap** for all eight examples, including any you skipped. **Explore wavelengths** brings back the original slider. Ask which invisible signals an animal might sense, then continue to the bee and pit viper.

Returning to an earlier question restores its votes. Choose **New poll** to replay it. Students can always use **Rejoin class**. Wait for the new question title before using controls on a second device.

The wavelength labels are examples. See [Vishay on remote controls](https://www.vishay.com/docs/80073/general.pdf), [NASA on infrared](https://science.nasa.gov/wp-content/uploads/2023/09/Electromagnetic_Math.pdf), [Wi-Fi bands](https://www.intel.com/content/www/us/en/products/docs/wireless/2-4-vs-5ghz.html), [FCC C-band](https://docs.fcc.gov/public/attachments/doc-409407a1.pdf), [oven wavelengths](https://wpcdn.web.wsu.edu/wp-labs/uploads/sites/1254/2016/04/Tang255.pdf) and [NASA on SMAP](https://science.nasa.gov/science-research/earth-science/a-decade-of-global-water-cycle-monitoring-nasa-soil-moisture-active-passive-mission/).

## Agriculture challenge

Students get one of twelve tiles in the western three quarters of the image. With 36 browser identities there are three per tile. Each student starts with a private view of their own labels and paints near the ring. Saved labels already go to the class. Choose **Compare class labels** to see pooled examples and inspect disagreement. Everyone needs at least two categories across the selected training examples.

Each contributor and tile supplies up to 320 training samples. One majority label counts per pixel, with unresolved ties omitted. The final quarter is excluded from training. Train, inspect a location in the east, add different examples in the west, and retrain the same model. The presenter can monitor how many devices have labeled or trained. Unsent strokes are kept in the same tab during a refresh and retried when connectivity returns. Keep that tab open. A presenter clear takes precedence over older drafts.

### Independent check

The owner can open **Check against independent observations** on the agriculture training page and download the reference template. Fill it with independently verified observations for the same scene, a source description and unique points of the form `[column, row, class]`. Coordinates are zero-based on the original 512 × 512 grid. Valid columns are 384–511 and valid rows are 0–511. Classes are 0 green crops, 1 water, 2 town and roads, 3 grass and dry fields.

The reference file stays in that browser. No reference dataset is bundled. Verify its provenance and reserve an untouched final test set if using these checks to tune a model. Training fit, prediction changes and agreement between two models do not measure independent accuracy.

## Test

Run `node --test test/*.test.mjs` from the repository root. Rehearse in two browser profiles. Cast a private vote, request help, move to agriculture, change the lens with Spotlight, refresh while labeling, then end and restart the class to confirm a clean session.
