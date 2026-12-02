# ASC · AR Platform

Turn a 3D model (or an animation made of many models) into a shareable AR experience in about two minutes. No coding, no GitHub, no redeploying for each project.

1. Open the **upload page**, drop in your `.glb` file(s) and a **target image**.
2. Click **Create**. You get a **link and a QR code**.
3. Anyone who scans the QR code points their camera at the target image and sees the model in AR. Everyone who scans the same code shares **one live session**: play, pause, rotate and scale are synchronised across all devices.

---

## Contents

- [How it works](#how-it-works)
- [One-time setup](#one-time-setup)
- [Creating a project](#creating-a-project)
- [Showing it to people](#showing-it-to-people)
- [Managing projects](#managing-projects)
- [Tips for good results](#tips-for-good-results)
- [Troubleshooting](#troubleshooting)
- [Limits and privacy](#limits-and-privacy)
- [Technical notes](#technical-notes)
- [Repository layout](#repository-layout)

---

## How it works

```
 you ──► admin.html ──► compiles the target image in your browser (.mind file)
                    └─► uploads target + models to Vercel Blob storage
                    └─► publishes a small project.json  ──►  link + QR code

 visitor scans QR ──► /?p=PROJECT_ID ──► viewer loads the project, opens the camera,
                                          finds the target image, shows the model in AR
                                          and syncs with everyone else in the same room
```

- **Vercel** hosts the pages and a few small server functions (in `api/`).
- **Vercel Blob** stores your files. Nothing is stored in this repository per project.
- **MindAR** tracks the target image. **three.js** draws the 3D models.
- **MQTT** (a free public relay) keeps all devices in sync.

---

## One-time setup

You only do this once. After that, new projects never touch GitHub or Vercel again.

### 1. Put the code on GitHub
Create a new GitHub repository and upload all the files from this repo (`index.html`, `admin.html`, `admin.js`, `package.json` and the whole `api/` folder). Check that `api/` contains four files: `_lib.js`, `project.js`, `projects.js`, `upload.js`.

### 2. Create the Vercel project
In Vercel choose **Add New → Project**, import the repository, leave every setting at its default (framework **Other**, no build command) and click **Deploy**.

### 3. Add storage (Vercel Blob)
1. In the project, open **Storage** (left sidebar) and click **Create Database**.
2. Choose **Blob** (not one of the partner databases).
3. Set access to **Public**. The upload code only works with public storage.
4. **Tick "Add a read-write token env var to this connection".** This creates `BLOB_READ_WRITE_TOKEN`, which the upload page needs.
5. Click **Create**.

If the store was created without that box ticked, open the store, use **Connect to Project** / **Update Project Connection**, and enable the read-write token.

### 4. Set your upload password
Go to **Settings → Environment Variables**, click **Add Environment Variable**, and add:

| Key | Value |
|---|---|
| `ADMIN_PASSWORD` | a password you choose |

This password protects the upload page. Only people who know it can add or delete projects. Viewing a project needs no password.

### 5. Redeploy
New environment variables only apply to **new** deployments. Go to **Deployments**, open the **⋯** menu on the latest one and click **Redeploy**. Wait until it says **Ready**.

### 6. Check that it works
Open `https://YOUR-APP.vercel.app/api/projects`(https://webglascarplatform.vercel.app/admin.html) in a browser. You should see:

```
{"error":"Wrong password"}
```

That means the server functions are running and the password variable is set. (If it says `ADMIN_PASSWORD is not set`, redo steps 4 and 5. If you see a 404 page, the `api/` folder did not deploy.)

---

## Creating a project

1. Open `https://YOUR-APP.vercel.app/admin.html`.
2. Enter your **password**.
3. Optionally type a **project name**.
4. Choose your **3D model(s)**: one or more `.glb` files.
5. Choose your **target image**: the picture the camera will look for.
6. Click **Create project** and wait. The page shows each stage:
   - checking the password and storage,
   - compiling the tracking data in your browser (10–60 seconds),
   - uploading the target and the models,
   - publishing.
7. When it finishes you get the **link**, a **QR code**, and buttons to copy the link, download the QR as an image, and open the viewer.

**Keep the browser tab open until it says Done.** If something fails halfway, the page cleans up the partial upload so nothing is left behind.

### One model or an animation?

| You choose | Result |
|---|---|
| **One** `.glb` file | A single static model. The playback controls are hidden. |
| **Several** `.glb` files | An animation. The files play one after another in **filename order**, with play/pause, previous/next, a scrub bar and a speed slider. |

Filenames are sorted the way people count: `frame_1, frame_2, frame_10` plays in that order (not `frame_1, frame_10, frame_2`). Zero-padding (`frame_001`) works too.

Only **`.glb`** files are supported. A `.gltf` with a separate `.bin` file cannot be uploaded. Export or convert it to a single `.glb` first.

---

## Showing it to people

- Print the QR code, put it on a slide, or share the link.
- Print the **target image** or show it on a second screen. This is what the camera has to see, so it must be visible when people scan.
- People open the link, tap **Open camera**, allow camera access, and point the camera at the target image. The model appears on it.
- Camera access needs HTTPS. Vercel provides that automatically.

### Controls in the viewer

| Action | Touch | Mouse |
|---|---|---|
| Rotate | drag with one finger | drag |
| Scale | pinch | scroll wheel |
| Play / pause, previous / next, speed | buttons and slider at the bottom | same |

### Shared sessions

Everyone who opens the same project link joins the same **room** automatically (the room is named after the project id). Inside a room, everyone sees the same step, the same play/pause state, the same rotation and the same scale. A late joiner is brought up to date automatically.

The pill at the top of the screen shows the room and how many devices are connected, for example `ROOM k3x9q2ab · 3 VIEWERS`.

To run **separate sessions** of the same project (for example two classes at the same time), add a room name to the link:

```
https://YOUR-APP.vercel.app/?p=PROJECT_ID&room=class-a
https://YOUR-APP.vercel.app/?p=PROJECT_ID&room=class-b
```

---

## Managing projects

At the bottom of the upload page, enter your password and click **Load**. Every project is listed with its name, id, number of models or frames, and date. For each one you can:

- **Open** the viewer,
- show its **Link + QR** again (so you can copy or re-download it),
- **Delete** it. This permanently removes the project and all its files and cannot be undone.

---

## Tips for good results

### Target image
- Pick an image with **lots of detail and contrast**: photos, maps, textured artwork. Plain logos, flat colours, and repeating patterns track poorly.
- Use JPG, PNG or WebP. (iPhone HEIC photos are not supported. Export as JPG first.)
- Large images are shrunk automatically to 1024 px on the longest side. Bigger would only slow down compiling.
- When scanning: keep the image **flat**, well lit and without glare, about 20–40 cm from the camera. If you show it on a screen, turn the brightness down a little to avoid reflections.

### 3D models
- The model is **scaled and centred automatically** to sit on the target (about 80% of its width). For an animation, the size and position are fitted using the **last frame** and applied to every frame, so keep all frames in the same coordinate space and origin.
- Models with textures or vertex colours keep them. Plain untextured materials are tinted **cyan**.
- Draco-compressed `.glb` files are supported.
- Smaller files load faster. For long sequences, reduce the polygon count where you can.

---

## Troubleshooting

### Upload page

| Message | What it means | Fix |
|---|---|---|
| `Wrong password` | The password doesn't match `ADMIN_PASSWORD`. | Retype it. Check the value in Vercel. |
| `ADMIN_PASSWORD is not set…` | The variable is missing, or the site hasn't been redeployed since you added it. | Add it, then redeploy. |
| `No token found` (or similar Blob error) | The Blob store isn't connected with a read-write token. | Redo setup step 3, then redeploy. |
| `Could not download the MindAR compiler…` | Your browser couldn't reach `cdn.jsdelivr.net`. | Check your connection, disable an ad blocker for this page, try again. |
| `Could not read that image…` | The image format isn't supported by your browser. | Use JPG, PNG or WebP. |
| `Only .glb files are supported…` | You picked `.gltf` or other files. | Convert to `.glb`. |

### Viewer

| Problem | Fix |
|---|---|
| `ERROR: Project not found` | The link is wrong, or the project was deleted. |
| `Camera error…` | Allow camera access in the browser. The page must be opened over HTTPS. |
| Model doesn't appear | Make sure the **whole** target image is visible, flat, well lit and not glaring. The top bar says `MARKER FOUND ✓` when tracking works. |
| Devices don't sync | Both must open the **same link** (same project and same `room`). The top pill should show `2 VIEWERS` or more. Try a hard refresh. |
| Pill shows `SYNC · CHANNEL_ERROR` or `CLOSED` | The public relay is unreachable. See [Changing the sync relay](#changing-the-sync-relay). |
| Old version showing after an update | Hard refresh, or open a private tab. |

---

## Limits and privacy

- **Anyone with a project link can view it.** The project id is a random 8-character code that can't be guessed, but it is not a secret: treat the link like an unlisted video.
- The uploaded files (models, target) have **public URLs** (the Blob store is public).
- **Only you can add or delete projects**, because that needs `ADMIN_PASSWORD`.
- The default sync relay is a **free public MQTT server**. Messages only contain playback state (step, rotation, scale), but it has no uptime guarantee. See below to change it.
- **Storage limits:** Vercel Blob has usage limits per plan (storage, data transfer, operations). The store's page in Vercel shows your current usage. Long animations viewed by many people use more data transfer.

---

## Technical notes

### Changing the sync relay
Near the top of the script in `index.html`:

```js
const SYNC_PROVIDER = 'mqtt';                          // 'mqtt' or 'supabase'
const MQTT_URL = 'wss://broker.hivemq.com:8884/mqtt';  // alternative: 'wss://broker.emqx.io:8084/mqtt'
const MQTT_TOPIC_PREFIX = 'asc-ar-viewer-v1';          // make this unique to you
```

- Change `MQTT_TOPIC_PREFIX` to something only you would use, so strangers on the same public relay can't collide with your rooms.
- If the relay is unreliable, switch `MQTT_URL` to the alternative.
- To use your own Supabase project instead, set `SYNC_PROVIDER = 'supabase'` and fill in `SUPABASE_URL` and `SUPABASE_ANON_KEY` just below.

### The original single-project mode
If you open the site **without** `?p=…`, the viewer falls back to the files in the repository root: `manifest.json` (the list of model files) and `targets.mind` (the compiled target). This is how the first version of the viewer worked. A fresh deployment of this platform doesn't need these files, so the plain address will show a "manifest.json not found" message. That is normal. Every project opens through its own `?p=` link.

### API endpoints

| Endpoint | Who can call it | What it does |
|---|---|---|
| `POST /api/upload` | upload page (needs password) | Issues short-lived upload tokens, only for paths under `projects/<id>/`. |
| `GET /api/project?id=ID` | public | Returns a project's target and model URLs. |
| `GET /api/projects` | password header | Lists projects. |
| `DELETE /api/projects?id=ID` | password header | Deletes a project and its files. |

### How a project is stored
Each project lives under `projects/<id>/` in the Blob store: `target.mind`, `marker.<ext>`, `frame-001.glb`, `frame-002.glb`, … and finally `project.json`. The manifest is written **last**, so a project only exists once everything else has uploaded successfully.

### About `admin.js`
`admin.js` is a pre-built bundle. It contains the upload page's code together with the Vercel Blob client and the QR-code library, so the site needs no build step. The MindAR compiler is loaded on demand from the jsDelivr CDN when you create a project.

---

## Repository layout

```
index.html      the AR viewer (what visitors open)
admin.html      the upload page (open /admin.html)
admin.js        the upload page's code (pre-built bundle)
package.json    tells Vercel to install @vercel/blob for the functions
api/
  _lib.js       shared password check and helpers
  upload.js     issues upload tokens
  project.js    returns one project (public)
  projects.js   lists / deletes projects (password)
```

## Credits

[MindAR](https://github.com/hiukim/mind-ar-js) (image tracking) · [three.js](https://threejs.org) (3D) · [Vercel](https://vercel.com) (hosting and Blob storage) · [MQTT.js](https://github.com/mqttjs/MQTT.js) (live sync) · [qrcode](https://github.com/soldair/node-qrcode) (QR codes)
