// main.js — boots Turbo Turf Cup: builds the match, wires the input and
// runs the frame loop. With ?shot=<name> in the address it instead poses
// one of the fixed scenes from scenes.js and holds it, which is how the
// screenshots in /screenshots were taken.

import { Match } from './match.js';
import { Input } from './input.js';
import { Sound } from './sound.js';
import { render } from './render.js';
import { applyScene } from './scenes.js';
import { mulberry32 } from './random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const sound = new Sound();
const input = new Input(canvas);
const match = new Match(sound, mulberry32(20261208));

canvas.addEventListener('pointerdown', () => sound.unlock());
window.addEventListener('keydown', () => sound.unlock());

const shot = new URLSearchParams(window.location.search).get('shot');
if (shot) {
  applyScene(match, shot);
  // Hold the posed frame; the crowd still breathes via the clock.
  const frame = (ms) => {
    render(ctx, match, ms / 1000);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
} else {
  let last = performance.now();
  const frame = (ms) => {
    const dt = Math.min(1 / 30, (ms - last) / 1000);
    last = ms;
    match.update(dt, input);
    render(ctx, match, ms / 1000);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
