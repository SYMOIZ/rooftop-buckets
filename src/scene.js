// All visuals are generated in code: no downloaded models or textures.
import * as THREE from 'three';
import { HOOP, BOARD, BALL_R } from './physics.js';

function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const courtTexture = () => canvasTexture(1024, 1024, (g, w, h) => {
  // 16 m square; the hoop sits at (w/2, h*0.25).
  const m = w / 16;
  const hx = w / 2;
  const hz = h * 0.25;
  g.fillStyle = '#35507a';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#b9553f';
  g.fillRect(hx - 2.45 * m, hz - 1.4 * m, 4.9 * m, 6 * m);
  g.strokeStyle = '#f4ead2';
  g.lineWidth = 7;
  g.strokeRect(hx - 2.45 * m, hz - 1.4 * m, 4.9 * m, 6 * m);
  g.beginPath();
  g.arc(hx, hz + 4.6 * m, 1.8 * m, 0, Math.PI * 2);
  g.stroke();
  g.beginPath();
  g.arc(hx, hz, 6 * m, 0.04, Math.PI - 0.04);
  g.stroke();
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = `rgba(0,0,0,${Math.random() * 0.12})`;
    g.fillRect(Math.random() * w, Math.random() * h, 3, 3);
  }
});

const ballTexture = () => canvasTexture(512, 256, (g, w, h) => {
  g.fillStyle = '#e8782a';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 5000; i++) {
    g.fillStyle = 'rgba(90,30,0,0.18)';
    g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
  }
  g.strokeStyle = '#2a160c';
  g.lineWidth = 6;
  g.beginPath();
  g.moveTo(0, h / 2);
  g.lineTo(w, h / 2);
  for (const x of [0, w / 4, w / 2, (3 * w) / 4, w]) {
    g.moveTo(x, 0);
    g.lineTo(x, h);
  }
  g.stroke();
});

const skyTexture = () => canvasTexture(16, 512, (g, w, h) => {
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#141a3c');
  grad.addColorStop(0.42, '#5b3f78');
  grad.addColorStop(0.52, '#f08a5d');
  grad.addColorStop(0.6, '#2a2340');
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);
});

function box(w, h, d, color, x, y, z) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color }));
  mesh.position.set(x, y, z);
  return mesh;
}

export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const scene = new THREE.Scene();
  scene.background = skyTexture();
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 200);

  scene.add(new THREE.HemisphereLight('#cdd6ff', '#3a2a22', 1.5));
  const sun = new THREE.DirectionalLight('#ffd2a8', 1.8);
  sun.position.set(-6, 9, 8);
  scene.add(sun);

  const court = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 16),
    new THREE.MeshStandardMaterial({ map: courtTexture(), roughness: 0.9 }),
  );
  court.rotation.x = -Math.PI / 2;
  court.position.z = 4;
  scene.add(court);

  // Skyline: seeded so it looks the same every run.
  let seed = 7;
  const rand = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const windowMat = new THREE.MeshBasicMaterial({ color: '#ffd98a' });
  const windowGeo = new THREE.PlaneGeometry(0.35, 0.5);
  for (let x = -40; x <= 40; x += 4.2) {
    const height = 3 + rand() * 11;
    const z = -18 - rand() * 10;
    scene.add(box(3.6, height, 3, '#1d1b33', x, height / 2 - 3, z));
    for (let i = 0; i < 6; i++) {
      const win = new THREE.Mesh(windowGeo, windowMat);
      win.position.set(x - 1.2 + rand() * 2.4, rand() * (height - 4), z + 1.51);
      scene.add(win);
    }
  }
  // Roof parapet.
  scene.add(box(16, 0.5, 0.3, '#5a4a63', 0, 0.25, -4));
  scene.add(box(0.3, 0.5, 16, '#5a4a63', -8, 0.25, 4));
  scene.add(box(0.3, 0.5, 16, '#5a4a63', 8, 0.25, 4));

  // Hoop assembly.
  scene.add(box(0.16, 3.6, 0.16, '#23253a', 0, 1.8, BOARD.z - 0.45));
  scene.add(box(0.1, 0.1, 0.45, '#23253a', 0, 3.3, BOARD.z - 0.22));
  const bh = BOARD.top - BOARD.bottom;
  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(BOARD.halfW * 2, bh),
    new THREE.MeshStandardMaterial({
      map: canvasTexture(360, 210, (g, w, h) => {
        g.fillStyle = '#eaf2ff';
        g.fillRect(0, 0, w, h);
        g.strokeStyle = '#1f2a55';
        g.lineWidth = 14;
        g.strokeRect(7, 7, w - 14, h - 14);
        g.strokeStyle = '#e2543a';
        g.lineWidth = 9;
        g.strokeRect(w / 2 - 55, h - 105, 110, 80);
      }),
    }),
  );
  board.position.set(0, BOARD.bottom + bh / 2, BOARD.z);
  scene.add(board);
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(HOOP.r, HOOP.tube, 10, 40),
    new THREE.MeshStandardMaterial({ color: '#ff5a2c', metalness: 0.3, roughness: 0.4 }),
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.set(HOOP.x, HOOP.y, HOOP.z);
  scene.add(rim);

  const netPoints = [];
  const N = 12;
  for (let i = 0; i < N; i++) {
    for (const dir of [1, -1]) {
      const a = (i / N) * Math.PI * 2;
      const b = ((i + dir * 1.5) / N) * Math.PI * 2;
      netPoints.push(
        new THREE.Vector3(Math.cos(a) * HOOP.r, 0, Math.sin(a) * HOOP.r),
        new THREE.Vector3(Math.cos(b) * HOOP.r * 0.6, -0.42, Math.sin(b) * HOOP.r * 0.6),
      );
    }
  }
  const net = new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints(netPoints),
    new THREE.LineBasicMaterial({ color: '#ffffff' }),
  );
  net.position.set(HOOP.x, HOOP.y, HOOP.z);
  scene.add(net);

  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(BALL_R, 32, 20),
    new THREE.MeshStandardMaterial({ map: ballTexture(), roughness: 0.75 }),
  );
  scene.add(ball);

  const view = new THREE.Vector3();
  const look = new THREE.Vector3();
  let first = true;

  /** Stand behind the shooting spot, looking at the hoop. */
  function frame(spot, dt) {
    const dist = Math.hypot(spot.x, spot.z);
    const back = camera.aspect < 0.8 ? 3.4 : 2.2;
    view.set(spot.x + (spot.x / dist) * back, 3.0, spot.z + (spot.z / dist) * back);
    const k = first ? 1 : 1 - Math.exp(-6 * dt);
    camera.position.lerp(view, k);
    look.lerp(new THREE.Vector3(0, 2.65, 0), k);
    camera.lookAt(look);
    first = false;
  }

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 0.8 ? 66 : 55;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  return { ball, net, frame, render: () => renderer.render(scene, camera) };
}
