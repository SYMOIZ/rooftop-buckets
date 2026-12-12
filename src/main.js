import './style.css';
import { createBall, stepBall, launchVelocity, STEP, SWEET_POWER } from './physics.js';
import { createMatch, spotPosition, isLong, isGolden, multiplier, tick, resolveShot } from './rules.js';
import { createScene } from './scene.js';
import { unlock, toggleMute, sfx } from './audio.js';

const $ = (id) => document.getElementById(id);
let world;
try {
  world = createScene($('game'));
} catch (error) {
  $('menu').innerHTML = '<h2>3D is unavailable</h2><p>This game needs WebGL. Turn on hardware acceleration or try another browser.</p>';
  throw error;
}
const BEST_KEY = 'rooftop-buckets-best';

const readBest = () => {
  try { return Number(localStorage.getItem(BEST_KEY)) || 0; } catch { return 0; }
};
const writeBest = (n) => {
  try { localStorage.setItem(BEST_KEY, String(n)); } catch { /* private mode */ }
};

let state = 'menu'; // menu | playing | paused | over
let match = createMatch();
let ball = null;
let drag = null;
const keys = { aim: 0, power: SWEET_POWER };
let toastTimer = 0;

function toast(text) {
  $('toast').textContent = text;
  toastTimer = 1.1;
}

function show(screen) {
  for (const id of ['menu', 'paused', 'over']) $(id).hidden = id !== screen;
  $('hud').hidden = screen === 'menu';
  $('controls').hidden = screen !== null;
}

function start() {
  unlock();
  match = createMatch();
  ball = null;
  state = 'playing';
  show(null);
  $('best').textContent = readBest();
}

function setPaused(paused) {
  if (state !== (paused ? 'playing' : 'paused')) return;
  state = paused ? 'paused' : 'playing';
  show(paused ? 'paused' : null);
}

function finish() {
  state = 'over';
  sfx.buzzer();
  const best = Math.max(readBest(), match.score);
  writeBest(best);
  $('best').textContent = best;
  $('final').textContent = match.score;
  $('summary').textContent =
    `${match.makes} of ${match.shots} shots made · longest streak ${match.best} · best score ${best}`;
  show('over');
}

function meter(power, aim) {
  $('meter-fill').style.height = `${power * 100}%`;
  $('aim-mark').style.left = `${50 + aim * 50}%`;
}

function shoot(power, aim) {
  if (state !== 'playing' || ball) return;
  const spot = spotPosition(match);
  ball = createBall(spot, launchVelocity(spot, power, aim));
  ball.long = isLong(spot);
  ball.from = spot;
}

function settle() {
  if (ball.resolved) return;
  ball.resolved = true;
  const swish = ball.scored && !ball.rim && !ball.board;
  const points = resolveShot(match, { made: ball.scored, swish, long: ball.long });
  if (ball.scored) toast(`${swish ? 'Swish! ' : ''}+${points}`);
  else toast('Miss');
}

// --- input ---------------------------------------------------------------
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** An upward swipe of about 25% of the screen height is the sweet spot. */
function readDrag(e) {
  const up = (drag.y - e.clientY) / window.innerHeight;
  const side = (e.clientX - drag.x) / Math.min(window.innerWidth, window.innerHeight);
  return { up, power: clamp((up / 0.25) * SWEET_POWER, 0, 1), aim: clamp(side * 2, -1, 1) };
}

const canvas = $('game');
canvas.addEventListener('pointerdown', (e) => {
  if (state !== 'playing' || ball) return;
  unlock();
  drag = { x: e.clientX, y: e.clientY, id: e.pointerId };
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const d = readDrag(e);
  meter(d.power, d.aim);
});
canvas.addEventListener('pointerup', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const d = readDrag(e);
  drag = null;
  if (d.up > 0.04) shoot(d.power, d.aim);
  meter(0, 0);
});
canvas.addEventListener('pointercancel', () => { drag = null; meter(0, 0); });

window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape' || e.code === 'KeyP') return setPaused(state === 'playing');
  if (e.code === 'KeyM') return void ($('mute').textContent = toggleMute() ? 'Sound off' : 'Sound on');
  if (state !== 'playing') return;
  if (e.code === 'ArrowLeft') keys.aim = clamp(keys.aim - 0.05, -1, 1);
  else if (e.code === 'ArrowRight') keys.aim = clamp(keys.aim + 0.05, -1, 1);
  else if (e.code === 'ArrowUp') keys.power = clamp(keys.power + 0.02, 0, 1);
  else if (e.code === 'ArrowDown') keys.power = clamp(keys.power - 0.02, 0, 1);
  else if (e.code === 'Space') shoot(keys.power, keys.aim);
  else return;
  e.preventDefault();
  meter(keys.power, keys.aim);
});

$('play').addEventListener('click', start);
$('again').addEventListener('click', start);
$('resume').addEventListener('click', () => setPaused(false));
$('pause').addEventListener('click', () => setPaused(true));
$('mute').addEventListener('click', () => { $('mute').textContent = toggleMute() ? 'Sound off' : 'Sound on'; });
document.addEventListener('visibilitychange', () => document.hidden && setPaused(true));

// --- loop ----------------------------------------------------------------
let last = performance.now();
let acc = 0;
function loop(now) {
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;
  if (state === 'playing') {
    tick(match, dt);
    acc += dt;
    while (acc >= STEP) {
      acc -= STEP;
      if (!ball) continue;
      for (const event of stepBall(ball)) {
        sfx[event]?.();
        if (event === 'score') settle();
      }
    }
    if (ball && (ball.age > 2.4 || (ball.p.y < 0.3 && ball.age > 1))) {
      settle();
      ball = null;
    }
    // A shot released before the buzzer still counts.
    if (match.over && !ball) finish();
  }

  const spot = spotPosition(match);
  const shown = ball ? ball.p : spot;
  world.ball.position.set(shown.x, shown.y, shown.z);
  if (ball) world.ball.rotation.x -= dt * 9;
  world.net.scale.y = ball?.scored && ball.p.y > 2.4 ? 1.35 : 1;
  // Keep the camera on the launch spot until the ball has landed.
  world.frame(ball ? ball.from : spot, dt);

  $('score').textContent = match.score;
  $('clock').textContent = Math.ceil(match.time);
  $('mult').textContent = `x${multiplier(match.streak)}`;
  $('hud').classList.toggle('golden', isGolden(match) && state === 'playing');
  toastTimer -= dt;
  $('toast').style.opacity = toastTimer > 0 ? 1 : 0;

  world.render();
  requestAnimationFrame(loop);
}
show('menu');
requestAnimationFrame(loop);

// Read-only hook used by the browser smoke test.
window.__game = { get state() { return state; }, get score() { return match.score; }, get makes() { return match.makes; }, get inFlight() { return Boolean(ball); } };
