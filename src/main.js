import '@fontsource-variable/schibsted-grotesk';
import './style.css';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import frames from './frames.json';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

const recording = new URLSearchParams(location.search).get('record') === '1';
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const frameUrl = (i) =>
  `${import.meta.env.BASE_URL}frames/frame-${String(i + 1).padStart(3, '0')}.webp`;

// Where each label line starts, in pixels of the 720x1280 open frame.
const PARTS = [
  { name: 'Grille', x: 482, y: 214 },
  { name: 'Copper ring', x: 497, y: 338 },
  { name: 'Driver', x: 486, y: 472 },
  { name: 'Ribbed body', x: 494, y: 810 },
  { name: 'Base and board', x: 487, y: 1072 },
];

for (const list of document.querySelectorAll('.labels')) {
  for (const part of PARTS) {
    const li = document.createElement('li');
    li.textContent = part.name;
    li.style.setProperty('--x', (part.x / 720) * 100);
    li.style.setProperty('--y', (part.y / 1280) * 100);
    list.append(li);
  }
}

// On narrow screens the open speaker slides left to make room for the labels.
const narrow = window.matchMedia('(max-width: 36rem)');
const OPEN_SHIFT = -8; // % of the stage width

function startStill() {
  document.documentElement.classList.add('static');
  document.querySelector('.still-closed').src = frameUrl(0);
  document.querySelector('.still-open').src = frameUrl(frames.count - 1);
  const openStage = document.querySelector('.still-open').parentElement;
  const shift = () => (openStage.style.translate = narrow.matches ? `${OPEN_SHIFT}% 0` : 'none');
  shift();
  narrow.addEventListener('change', shift);
  if (recording) autoScroll();
}

function startScene() {
  const scene = document.querySelector('.scene');
  const stage = scene.querySelector('.stage');
  const canvas = scene.querySelector('canvas');
  const context = canvas.getContext('2d');
  const labels = scene.querySelector('.labels');
  const hero = scene.querySelector('.hero');
  const hint = scene.querySelector('.hint');
  const loader = scene.querySelector('.loader');

  const images = new Array(frames.count);
  let wanted = 0; // frame the scroll position asks for
  let drawn = -1; // frame currently on the canvas

  // Draw only when the picture actually changes.
  function draw() {
    let i = wanted;
    while (i > 0 && !images[i]) i--; // not loaded yet: use the closest earlier one
    if (!images[i] || i === drawn) return;
    context.drawImage(images[i], 0, 0, canvas.width, canvas.height);
    drawn = i;
  }

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.min(720, Math.round(stage.clientWidth * ratio));
    if (width === canvas.width) return;
    canvas.width = width;
    canvas.height = Math.round((width * 16) / 9);
    drawn = -1;
    draw();
  }

  // Turn "how open" (0 to 1) into a frame number.
  function frameFor(openness) {
    const p = frames.positions;
    let i = 0;
    while (i < p.length - 1 && p[i + 1] <= openness) i++;
    if (i < p.length - 1 && p[i + 1] - openness < openness - p[i]) i++;
    return i;
  }

  // Scroll progress (0 to 1) -> closed > open > hold > closed
  const OPEN_END = 0.42;
  const CLOSE_START = 0.66;
  const CLOSE_END = 0.97;
  const clamp = gsap.utils.clamp(0, 1);

  function update(progress) {
    let openness = 1;
    if (progress < OPEN_END) openness = progress / OPEN_END;
    else if (progress > CLOSE_START) openness = 1 - (progress - CLOSE_START) / (CLOSE_END - CLOSE_START);
    openness = clamp(openness);

    wanted = frameFor(openness);
    draw();

    labels.classList.toggle('on', openness > 0.99);
    stage.style.translate = narrow.matches ? `${OPEN_SHIFT * openness}% 0` : 'none';
    const fade = clamp(1 - progress / 0.07);
    hero.style.opacity = fade;
    hint.style.opacity = fade;
  }

  async function load(i) {
    const image = new Image();
    image.src = frameUrl(i);
    try {
      await image.decode();
      images[i] = image;
    } catch {
      console.error(`Could not load ${image.src}`);
    }
  }

  async function loadAll() {
    await load(0); // the closed speaker shows first
    draw();
    let next = 1;
    let done = 1;
    const worker = async () => {
      while (next < frames.count) {
        await load(next++);
        done++;
        const part = done / frames.count;
        loader.style.setProperty('--loaded', part);
        loader.firstElementChild.textContent = `Loading ${Math.round(part * 100)}%`;
        drawn = -1;
        draw();
      }
    };
    await Promise.all(Array.from({ length: 6 }, worker));
    loader.classList.add('done');
  }

  resize();
  window.addEventListener('resize', resize);

  const trigger = ScrollTrigger.create({
    trigger: scene,
    start: 'top top',
    end: '+=500%',
    pin: true,
    scrub: true,
    onUpdate: (self) => update(self.progress),
    onRefresh: (self) => update(self.progress),
  });
  update(trigger.progress);

  loadAll().then(() => {
    if (recording) autoScroll();
  });
}

// Recording mode: scroll the whole page in 12 seconds.
function autoScroll() {
  window.scrollTo(0, 0);
  const position = { y: 0 };
  gsap.to(position, {
    y: () => document.documentElement.scrollHeight - window.innerHeight,
    duration: 12,
    delay: 1,
    ease: 'none',
    onUpdate: () => window.scrollTo(0, position.y),
    onComplete: () => (document.documentElement.dataset.recorded = 'done'),
  });
}

if (recording) {
  document.documentElement.classList.add('record');
  history.scrollRestoration = 'manual';
}

if (reducedMotion) startStill();
else startScene();
