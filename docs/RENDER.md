# Run one Satellite Lab classroom on Render

[Open the Render setup for this repository](https://render.com/deploy?repo=https%3A%2F%2Fgithub.com%2Fejalilva%2FSatellite-lab)

## Start the demonstration

1. Sign in to Render and select a Hobby workspace. Review the [Blueprint](../render.yaml) from this repository. It requests a single Starter web service in Virginia and a 1 GB persistent disk. No other database service is needed. Check the price shown before approving. If you already deployed a classroom, open that service instead of creating a duplicate.
2. Once the service shows **Live**, open its HTTPS address ending in `.onrender.com`. Keep this address for testers. The GitHub Pages link is still the independent demo. No domain or DNS change is needed.
3. In that service's **Environment** settings, privately reveal the generated `CLASSROOM_OWNER_PASSWORD`. In the classroom open **Staff sign-in**, enter username `owner` and paste that value. Keep the owner login, environment page and activity log off the projector. Use the separate `host` account and `CLASSROOM_HOST_PASSWORD` to present. Never send staff credentials or environment screenshots to participants.
4. Open **Guest passwords**. Choose **Class · multiple sign-ins**, set a lifetime and select **Create password**. Copy the guest password before closing the dialog. Under **Share a classification map**, choose **Floods** for rehearsal or **Agriculture** for the main demonstration. Use **Copy map link**. Send the password privately, separate from the link.

## Test joint classification without voting

Use at least two separate devices or browser profiles. Tabs in the same profile share a participant. A link ending in `/#flood/4` or `/#farms/4` opens the labeling step immediately after guest sign-in. A complete test takes just a few strokes.

- Wait for **Live**. Both testers should paint small examples of the same two categories in different locations. Leave the eastern quarter untouched. On the agriculture map try irrigated crops and water.
- Select **All students** and check for two contributors. Wait for the same combined pixel count on both screens. Select a student who supplied both labels, then **Train both models**. Each device fits the individual and pooled models locally using the shared labels. No poll is required.
- Each map has one shared dataset. New passwords, revocation and server restarts preserve prior labels. To rehearse on the same map, have each tester use **Clear my labels** and wait for the saved count to update before signing out.
- Explain that participants see the pooled labels and votes, and that the organizer can review activity under generated participant identifiers. See [the classroom notes](CLASSROOM.md#organizer-access).

## End a one-month run

Render bills for resources while active. This setup has **no automatic cancellation**. Set a calendar reminder when you approve the service and check workspace usage, including outbound bandwidth. The quoted base price excludes possible overages and taxes.

After the demo, revoke guest passwords and export any records you want to keep. In Render, disconnect the Blueprint if it manages this service, then delete the classroom web service and confirm the persistent disk is gone. Disconnecting alone leaves resources running. Check Billing for remaining charges. Deleting the disk removes the classroom data. Leave the separate GitHub Pages deployments intact.

## Operations

The service runs `node classroom.mjs`. Render supplies the port, TLS termination and three randomly generated role passwords. The server issues secure cookies, checks SQLite at `/healthz` and stores classroom data under `/var/data/satellite-lab`. Keep one instance with its disk attached. Changing any role password invalidates existing sessions and guest passes. Automatic code deploys are disabled for this demo. Deploy deliberately outside the event.

[Render billing](https://render.com/docs/faq) · [Persistent disks](https://render.com/docs/disks) · [Blueprint guide](https://render.com/docs/infrastructure-as-code) · [Classroom controls](CLASSROOM.md)
