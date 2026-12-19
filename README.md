# Satellite Lab

[Open the interactive demo](https://ejalilva.github.io/Satellite-lab/?v=0f2543d). Ask the organizer for a shared password or use **Request a demo password**. No GitHub account is required. Each visitor works independently. Reloading resets the session.

GitHub Pages serves the encrypted individual tour in `index.html`. The browser checks the code locally. This gate is for demo access only. Source code and sample data are public. Keep sensitive data and live student records off Pages.

To rotate the shared code or refresh the tour after editing lessons, install Python's `cryptography` package and run `python tools/build_pages.py` locally from a full checkout. Save the printed code privately and commit the regenerated `index.html`. Older downloaded copies and Git history remain usable with their original codes. For expiring passes, live voting and shared maps, use the separate [classroom server](docs/CLASSROOM.md).

## Explore the lessons

Open IMERG and choose **Follow the rain** for the Jamaica landslide and Maryland drought activities. Open GEDI to compare forest heights and see the California coast redwoods. See the [lesson guide and imagery credits](docs/EDITION.md) or [watch the ISS film](media/orbit.mp4).

## Run a live classroom

[Rehearse a guided class](docs/GUIDED-CLASSROOM.md) with private presenter controls, two voting rounds, synchronized maps and assigned training tiles. Start the class before handing out a passcode.

[Deploy this classroom to Render](https://render.com/deploy?repo=https%3A%2F%2Fgithub.com%2Fejalilva%2FSatellite-lab) · [Sign in, invite testers and stop billing](docs/RENDER.md)

One paid service and a 1 GB disk support joint classification. Opening the setup link lets you review the deployment. Once activated, billing continues until the resources are removed.

Use Node.js 22.13 or newer. Run `node start.mjs` for a local session or `node rehearse.mjs` for a phone rehearsal on trusted Wi-Fi. For a remote class, use the [HTTPS server instructions](docs/CLASSROOM.md). Run `node --test test/*.test.mjs` to check sign-in, polls and shared activities.

## Repository guide

- [app](app/) contains the login and classroom templates, scripts and styles.
- [server](server/) contains the classroom API and database schema. The root launchers start the server.
- [docs](docs/) contains the guides and an archived review package. Use the link above for the current demo.
- [extras](extras/) includes the [animated website button](extras/satellite-lab-button.html). Change its destination to switch between the demo and a hosted classroom.
- [tools](tools/) contains the build scripts and the NISAR notebook.
- [media](media/), [photos](photos/) and [scenes](scenes/) contain public resources. Font and QR licenses are in [licenses](licenses/).
