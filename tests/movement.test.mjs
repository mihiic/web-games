import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buildRoom, ROOM } from '../src/world.js';
import { Hero, PLAYER } from '../src/hero.js';

const scene = new THREE.Scene();
const world = buildRoom(scene);
const hero = new Hero(scene, world.colliders, world.bounds, world.spawn);

const DT = 1 / 120;

function simulate({ start = [0, 0, 2.8], seconds = 1, input = () => [0, 0], jumps = [] }) {
  hero.reset();
  hero.position.set(...start);
  hero.velocity.set(0, 0, 0);
  hero.grounded = true;
  hero.coyote = 0;

  const events = [];
  const steps = Math.round(seconds / DT);
  let nextJump = 0;
  let maxY = hero.position.y;

  for (let i = 0; i < steps; i += 1) {
    const t = i * DT;
    while (nextJump < jumps.length && t >= jumps[nextJump]) {
      hero.queueJump();
      nextJump += 1;
    }
    const [mx, mz] = input(t, hero);
    const ev = hero.update(DT, mx, mz);
    if (ev.jumped) events.push('jump');
    if (ev.landed) events.push(`land:${hero.position.y.toFixed(2)}`);
    maxY = Math.max(maxY, hero.position.y);
    assert.ok(hero.position.y >= -0.001, `hero je propao kroz pod u t=${t.toFixed(3)}`);
  }

  return {
    pos: hero.position.toArray(),
    velocity: hero.velocity.toArray(),
    grounded: hero.grounded,
    maxY,
    events,
  };
}

const near = (a, b, eps = 0.02) => Math.abs(a - b) <= eps;
const NORTH = [0, -1];
const SOUTH = [0, 1];
const EAST = [1, 0];
const WEST = [-1, 0];

function checkPenetration() {
  const feet = hero.position.y;
  for (const box of world.colliders) {
    if (!box.blocksAlways) {
      if (feet >= box.maxY - PLAYER.stepTolerance) continue;
      if (feet + PLAYER.height <= box.minY + 0.02) continue;
    }
    const cx = Math.min(box.maxX, Math.max(box.minX, hero.position.x));
    const cz = Math.min(box.maxZ, Math.max(box.minZ, hero.position.z));
    const dist = Math.hypot(hero.position.x - cx, hero.position.z - cz);
    assert.ok(dist >= PLAYER.radius - 0.01, `hero je ušao u sudar (${dist.toFixed(3)} < ${PLAYER.radius})`);
  }
}

test('svijet se izgradi i sadrži saonice, stolove i slot aparate kao prepreke', () => {
  assert.equal(world.colliders.length, 19);
  assert.ok(world.colliders.every((c) => c.blocksAlways));
  assert.equal(scene.children.length >= 2, true);
});

test('mirovanje: hero stoji na spawnu', () => {
  const r = simulate({ seconds: 0.6 });
  assert.deepEqual(r.pos.map((v) => +v.toFixed(3)), [0, 0, 2.8]);
  assert.equal(r.grounded, true);
});

test('WASD smjerovi: heroj može izaći izvan početnog kadra na beskrajni pod', () => {
  // Istočno — daleko izvan početnih granica (±12).
  let r = simulate({ start: [4, 0, 6.9], seconds: 3, input: () => EAST });
  assert.ok(r.pos[0] > 20, `x=${r.pos[0]}`);
  assert.ok(near(r.pos[2], 6.9));
  // Zapadno
  r = simulate({ start: [-4, 0, 6.9], seconds: 3, input: () => WEST });
  assert.ok(r.pos[0] < -20, `x=${r.pos[0]}`);
  // Sjeverno
  r = simulate({ start: [4, 0, 4], seconds: 3, input: () => NORTH });
  assert.ok(r.pos[2] < -10, `z=${r.pos[2]}`);
  // Južno
  r = simulate({ start: [4, 0, 4], seconds: 3, input: () => SOUTH });
  assert.ok(r.pos[2] > 10, `z=${r.pos[2]}`);
});

test('saonice zaustavljaju kretanje i ne mogu se preskočiti', () => {
  // Prednja (južna) strana saonica je na z = 0.7.
  let r = simulate({ seconds: 1.4, input: () => NORTH });
  assert.ok(near(r.pos[2], 0.7 + PLAYER.radius));
  assert.ok(near(r.pos[0], 0));

  // Skok prema saonicama ne prolazi kroz njih.
  r = simulate({ seconds: 1.9, input: () => NORTH, jumps: [0, 0.5, 0.9] });
  assert.ok(near(r.pos[2], 0.7 + PLAYER.radius));
  assert.ok(r.maxY > 1.6);
  assert.equal(r.grounded, true);
});

test('skok: visina je dovoljna za platforme, slijetanje je na pod', () => {
  const r = simulate({ seconds: 1, jumps: [0.05] });
  assert.ok(r.maxY > 1.6 && r.maxY < 1.9, `maxY=${r.maxY}`);
  assert.equal(r.grounded, true);
  assert.ok(near(r.pos[1], 0));
  assert.ok(r.events.includes('jump'));
  assert.ok(r.events.some((e) => e.startsWith('land:')));
});

test('otpuštanje tipke zaustavlja heroja (nema klizanja)', () => {
  const r = simulate({
    start: [3, 0, 6],
    seconds: 1.4,
    input: (t) => (t < 0.4 ? EAST : [0, 0]),
  });
  assert.ok(Math.hypot(r.velocity[0], r.velocity[2]) < 0.01);
  assert.ok(r.pos[0] > 4 && r.pos[0] < 6.5);
});

test('nasumično lutanje oko saonica ne probija sudar', () => {
  hero.reset();
  hero.position.set(4, 0, 5);
  const dirs = [[1, 0], [-1, 0], [0, -1], [0, 1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]];
  for (let seg = 0; seg < 24; seg += 1) {
    const [dx, dz] = dirs[seg % dirs.length];
    for (let i = 0; i < 75; i += 1) {
      if (i % 22 === 0) hero.queueJump();
      hero.update(DT, dx, dz);
      checkPenetration();
    }
  }
});

test('world.update radi bez DOM-a (snijeg i animacija)', () => {
  for (let i = 0; i < 5; i += 1) world.update(1 / 60, i / 60);
  assert.ok(true);
});
