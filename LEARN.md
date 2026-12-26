# Learn this project

## The big idea

A video is just many pictures shown quickly. Here, **your scrolling** decides which
picture you see. Scroll down and the speaker opens. Scroll back up and it closes.

## The files

| File | What it is |
| --- | --- |
| `index.html` | The words and boxes on the page: title, scene, ending, footer. |
| `src/style.css` | How it looks: colours, sizes, soft picture edges, phone and computer layouts. |
| `src/main.js` | What it does: loads pictures, watches the scroll, draws, shows labels. |
| `src/frames.json` | Made by the frames script. How many pictures, and where each one sits from closed (0) to open (1). |
| `public/frames/` | The 120 pictures. Frame 001 is closed, frame 120 is open. |
| `scripts/frames.mjs` | Makes those pictures from the video. |
| `scripts/screenshots.mjs` | A robot visitor. Opens the site, takes screenshots, reports errors. |
| `vite.config.js` | Tells Vite the site lives under `/unit-01/`. |
| `package.json` | The list of tools used, and the `npm run` commands. |
| `.github/workflows/deploy.yml` | Tells GitHub to build and publish the site after every push. |
| `.gitignore` | Things Git should not save, like `node_modules` and the video. |

## How scroll becomes a frame number

There are three steps, all in `src/main.js`.

**1. Scroll becomes progress.** The scene is *pinned*: it stays on screen while you
scroll five screen heights. ScrollTrigger gives a number called `progress`, from
0 (start) to 1 (end).

**2. Progress becomes openness** (function `update`). 0 means closed, 1 means open.

| progress | what happens | openness |
| --- | --- | --- |
| 0 to 0.42 | opening | goes from 0 to 1 |
| 0.42 to 0.66 | hold | stays 1 |
| 0.66 to 0.97 | closing | goes from 1 to 0 |

Example: progress 0.21 is halfway through opening, so openness is 0.5.

**3. Openness becomes a frame** (function `frameFor`). `frames.json` says how open
each picture is. We pick the picture whose number is closest.

Why not just `openness x 119`? Because the video does not move at one speed. Its
last closing part is fast. The frames script measures how much changes between
pictures, and gives big changes more room. So the movement feels even.

## Why a canvas, and not a video

A video is made to play forwards. Jumping around inside it (called *scrubbing*) is
often slow and jumpy, especially on phones. With a `<canvas>` we already hold every
picture in memory and just paint the one we need, forwards or backwards. We only
paint when the frame number changes, which saves battery.

## Small things that make it feel good

- The first picture loads first, so you see the speaker straight away.
- The other 119 load after it, with a small percentage in the corner.
- The picture edges fade out with a CSS `mask`, so you do not see a rectangle.
- On phones the speaker slides a little left when open, to make room for labels.

## Three changes to try

Run `npm run dev` first. The page updates when you save.

1. **Change the accent colour.** In `src/style.css`, change `--copper: #cf9068;`
   to `#7fb0c9`. The label lines and the button change. The picture does not.
2. **Hold the open speaker longer.** In `src/main.js`, change `CLOSE_START = 0.66`
   to `0.76`. It now stays open longer and closes faster.
3. **Rename a part.** In `src/main.js`, find the `PARTS` list and change `'Driver'`
   to `'Speaker cone'`. Then try changing its `y` number and watch the line move.
