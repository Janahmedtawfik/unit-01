# Unit 01

A one-page product site for a fictional speaker. As you scroll, the speaker comes
apart, then closes again. A portfolio demo by **Nexcode Builds**.

**Live site:** https://janahmedtawfik.github.io/unit-01/

![The speaker fully open, with a label on each part](docs/screenshot.png)

## What it does

- Scrolling moves the speaker: closed, open, hold, closed.
- Labels point to the parts when it is fully open.
- With "reduce motion" turned on, it shows two still pictures instead.
- Add `?record=1` to the address to scroll the page automatically in 12 seconds,
  for screen recording.

## How it works

- `npm run frames` turns an 8 second video into 120 WebP pictures, saved in reverse.
- The page draws one picture at a time on a `<canvas>`. No video is scrubbed.
- GSAP ScrollTrigger pins the scene and reports how far you have scrolled.
- Frames with more movement get more scroll distance, so the speed feels even.

Built with Vite, plain JavaScript and GSAP. Font: Schibsted Grotesk, hosted with
the site. Deployed to GitHub Pages with GitHub Actions.

## Run it

You need Node.js 22 or newer.

```bash
npm install
npm run dev
```

Other commands:

| Command | What it does |
| --- | --- |
| `npm run build` | Makes the finished site in `dist/` |
| `npm run preview` | Serves the finished site |
| `npm run frames` | Rebuilds the frames. Needs `speaker.mp4` (not in this repo) and ffmpeg |
| `npm run shots` | Screenshots and checks, using Microsoft Edge. Run `npm run preview` first |

## About the visuals

The speaker does not exist. The video it comes from is **AI-generated**, so small
details (the circuit board, the fine mesh) are not engineering drawings and may not
be physically accurate. The product has no specs, price or reviews.
