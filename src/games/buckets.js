import { LEVELS, HOOP, BOARD, BALL_R, STEP, SWEET_POWER, createRound, spotFor, shoot, step, hoopX, starsFor } from '../logic/buckets.js';

export default {
  id: 'buckets', name: 'Rooftop Buckets', icon: '🏀', levels: LEVELS,
  about: 'Swipe up to shoot, the hoop starts sliding',
  describe: (l) => `${l.goal} baskets${l.sway ? ' · moving hoop' : ''}`,
  mount(s) {
    const { THREE, paint, mesh, material } = s;
    const scene = s.scene();
    const camera = s.camera(55);
    const box = (...a) => s.box(...a);
    mesh(new THREE.PlaneGeometry(16, 16), paint.sand, scene, 0, 0, 4).rotation.x = -Math.PI / 2;
    for (const [w, d, x, z] of [[0.08, 6, -2.4, 3], [0.08, 6, 2.4, 3], [4.88, 0.08, 0, 6]]) box(w, 0.02, d, paint.white, scene, x, 0.01, z);
    let seed = 7;
    const rand = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    for (let x = -40; x <= 40; x += 4.2) {
      const height = 3 + rand() * 11;
      const z = -18 - rand() * 10;
      box(3.6, height, 3, rand() > 0.5 ? paint.weedA : paint.weedB, scene, x, height / 2 - 3, z);
      for (let i = 0; i < 6; i++) box(0.35, 0.5, 0.05, '#ffd98a', scene, x - 1.2 + rand() * 2.4, rand() * (height - 4), z + 1.52);
    }
    box(16, 0.5, 0.3, paint.fin, scene, 0, 0.25, -4);
    box(0.3, 0.5, 16, paint.fin, scene, -8, 0.25, 4);
    box(0.3, 0.5, 16, paint.fin, scene, 8, 0.25, 4);

    const hoop = new THREE.Group();
    scene.add(hoop);
    box(0.16, 3.6, 0.16, paint.dark, hoop, 0, 1.8, BOARD.z - 0.45);
    box(0.1, 0.1, 0.45, paint.dark, hoop, 0, 3.3, BOARD.z - 0.22);
    const bh = BOARD.top - BOARD.bottom;
    box(BOARD.halfW * 2, bh, 0.04, paint.white, hoop, 0, BOARD.bottom + bh / 2, BOARD.z - 0.03);
    for (const [w, h, x, y] of [[0.62, 0.035, 0, 3.55], [0.62, 0.035, 0, 3.1], [0.035, 0.45, -0.31, 3.33], [0.035, 0.45, 0.31, 3.33]]) box(w, h, 0.01, paint.jelly, hoop, x, y, BOARD.z);
    mesh(new THREE.TorusGeometry(HOOP.r, HOOP.tube, 10, 40), material('#ff5a2c'), hoop, 0, HOOP.y, 0).rotation.x = Math.PI / 2;
    const netPoints = [];
    for (let i = 0; i < 12; i++) {
      for (const dir of [1, -1]) {
        const a = (i / 12) * Math.PI * 2;
        const b = ((i + dir * 1.5) / 12) * Math.PI * 2;
        netPoints.push(new THREE.Vector3(Math.cos(a) * HOOP.r, 0, Math.sin(a) * HOOP.r), new THREE.Vector3(Math.cos(b) * HOOP.r * 0.6, -0.42, Math.sin(b) * HOOP.r * 0.6));
      }
    }
    const net = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(netPoints), new THREE.LineBasicMaterial({ color: '#ffffff' }));
    net.position.y = HOOP.y;
    hoop.add(net);

    const ball = new THREE.Group();
    mesh(new THREE.SphereGeometry(BALL_R, 24, 16), paint.fish, ball);
    for (const [x, y] of [[0, 0], [Math.PI / 2, 0], [0, Math.PI / 2]]) mesh(new THREE.TorusGeometry(BALL_R, 0.006, 6, 32), paint.dark, ball).rotation.set(x, y, 0);
    scene.add(ball);

    const view = new THREE.Vector3();
    const target = new THREE.Vector3();
    const look = new THREE.Vector3(0, 2.65, 0);
    let round;
    let drag = null;
    let meter = 0;
    let acc = 0;
    let jump = true;

    function start(level) {
      round = createRound(level);
      drag = null;
      meter = 0;
      acc = 0;
    }
    /** An upward swipe of a quarter of the screen is the sweet spot. */
    const read = (x, y) => {
      const up = (drag.y - y) / innerHeight;
      return { up, power: Math.max(0, Math.min(1, (up / 0.25) * SWEET_POWER)), aim: Math.max(-1, Math.min(1, ((x - drag.x) / Math.min(innerWidth, innerHeight)) * 2)) };
    };

    return {
      scene,
      camera,
      resize(aspect) { camera.fov = aspect < 0.8 ? 66 : 55; },
      preview() { start(LEVELS[0]); jump = true; },
      start(level) { start(level); jump = true; },
      advance: start,
      update(dt) {
        const events = [];
        acc += dt;
        while (acc >= STEP && !round.result) {
          acc -= STEP;
          events.push(...step(round));
        }
        return events.map((e) => ({ basket: 'good', miss: 'bad', rim: 'tick' })[e] ?? e);
      },
      key(code) { if (code === 'Space') shoot(round); },
      pointer(type, x, y) {
        if (type === 'down') drag = { x, y };
        else if (type === 'move' && drag) meter = read(x, y).power;
        else if (drag) {
          const d = read(x, y);
          drag = null;
          meter = 0;
          if (type === 'up' && d.up > 0.04) shoot(round, d.power, d.aim);
        }
      },
      draw(time, dt) {
        hoop.position.x = hoopX(round.level, round.clock);
        const spot = round.ball?.from ?? spotFor(round);
        const at = round.ball?.p ?? spot;
        ball.position.set(at.x, at.y, at.z);
        if (round.ball) ball.rotation.x -= dt * 9;
        net.scale.y = round.ball?.scored && round.ball.p.y > 2.4 ? 1.35 : 1;
        const dist = Math.hypot(spot.x, spot.z);
        const back = camera.aspect < 0.8 ? 3.4 : 2.2;
        view.set(spot.x + (spot.x / dist) * back, 3, spot.z + (spot.z / dist) * back);
        const k = jump ? 1 : 1 - Math.exp(-6 * dt);
        jump = false;
        camera.position.lerp(view, k);
        camera.lookAt(target.copy(look));
      },
      hud: () => ({ goal: `🏀 ${round.made}/${round.level.goal}`, extra: `⏱ ${Math.ceil(Math.max(round.time, 0))}`, progress: round.made / round.level.goal, meter, hint: round.shots === 0 && !round.ball ? 'Swipe up to shoot' : '' }),
      stars: () => starsFor(round),
      score: () => round.score,
      info: () => ({ inFlight: Boolean(round.ball), made: round.made }),
    };
  },
};
