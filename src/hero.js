import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export const PLAYER = Object.freeze({
  radius: 0.42,
  height: 1.55,
  speed: 5.7,
  groundAccel: 47,
  groundDecel: 42,
  airAccel: 30,
  airDecel: 20,
  gravity: 34,
  jumpSpeed: 10.9,
  maxFall: 24,
  coyoteTime: 0.1,
  jumpBufferTime: 0.12,
  stepTolerance: 0.08,
  supportRadius: 0.34,
});

const CUBE = new THREE.BoxGeometry(1, 1, 1);
const MODEL_SCALE = 1.0;
const clamp = THREE.MathUtils.clamp;

function approach(current, target, maxDelta) {
  if (current < target) return Math.min(current + maxDelta, target);
  if (current > target) return Math.max(current - maxDelta, target);
  return current;
}

function circleOverlapsBox(px, pz, radius, box) {
  const cx = clamp(px, box.minX, box.maxX);
  const cz = clamp(pz, box.minZ, box.maxZ);
  const dx = px - cx;
  const dz = pz - cz;
  return dx * dx + dz * dz < radius * radius;
}

const MATERIALS = {
  body: new THREE.MeshStandardMaterial({
    color: 0x33a8a1,
    emissive: 0x083c3b,
    emissiveIntensity: 0.5,
    roughness: 0.52,
    metalness: 0.12,
  }),
  bodyDark: new THREE.MeshStandardMaterial({
    color: 0x1f6668,
    emissive: 0x052526,
    emissiveIntensity: 0.5,
    roughness: 0.6,
    metalness: 0.1,
  }),
  ivory: new THREE.MeshStandardMaterial({
    color: 0xf0e6d1,
    emissive: 0x3c3426,
    emissiveIntensity: 0.32,
    roughness: 0.58,
    metalness: 0.04,
  }),
  bronze: new THREE.MeshStandardMaterial({
    color: 0xd49a55,
    emissive: 0x3b2209,
    emissiveIntensity: 0.4,
    roughness: 0.4,
    metalness: 0.36,
  }),
  leather: new THREE.MeshStandardMaterial({ color: 0x463222, roughness: 0.78, metalness: 0.04 }),
  cape: new THREE.MeshStandardMaterial({
    color: 0xe87f34,
    emissive: 0x4a1a05,
    emissiveIntensity: 0.45,
    roughness: 0.8,
    metalness: 0.0,
  }),
  eye: new THREE.MeshStandardMaterial({
    color: 0x061719,
    emissive: 0x8dfbff,
    emissiveIntensity: 2.5,
    roughness: 0.35,
    metalness: 0.0,
  }),
};

export class Hero {
  constructor(scene, colliders, bounds, spawn) {
    this.colliders = colliders;
    this.bounds = bounds;
    this.spawn = spawn.clone();

    this.position = new THREE.Vector3();
    this.velocity = new THREE.Vector3();

    this.angle = 0;
    this.targetAngle = 0;
    this.grounded = true;
    this.coyote = PLAYER.coyoteTime;
    this.jumpBuffer = 0;

    this.time = 0;
    this.walkPhase = 0;
    this.squash = 0;
    this.lean = 0;
    this.capeAngle = 0.16;
    this._pushX = 0;
    this._pushZ = 0;

    this.group = new THREE.Group();
    this.group.name = 'hero';
    this.model = new THREE.Group();
    this.group.add(this.model);
    scene.add(this.group);

    this._buildModel();
    this.reset();
  }

  _buildModel() {
    // Pelirina ogrtač (pivot ostaje za animaciju; model dolazi iz GLB-a).
    this.capePivot = new THREE.Group();
    this.capePivot.position.set(0, 0.95, -0.33);
    this.capePivot.rotation.x = this.capeAngle;
    this.model.add(this.capePivot);

    this.avatar = null;
    this._modelToken = 0;
    if (typeof window === 'undefined') return;
    this.setModel('./characters/base.glb');
  }

  /** Učitaj/zamijeni model igrača (Base / Gray / Fade / Light). */
  setModel(url) {
    if (typeof window === 'undefined') return;
    const token = (this._modelToken += 1);
    const loader = new GLTFLoader();
    loader.load(
      url,
      (gltf) => {
        if (token !== this._modelToken) return;
        const avatar = gltf.scene;
        avatar.traverse((obj) => {
          if (obj.isMesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
            // Posvijetli tamne materijale i dodaj blagi vlastiti fill.
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            for (const mat of mats) {
              if (!mat) continue;
              if (mat.color) {
                mat.color.multiplyScalar(1.45).lerp(new THREE.Color(0xffffff), 0.08);
                if (mat.emissive) {
                  mat.emissive.copy(mat.color);
                  mat.emissiveIntensity = 0.28;
                }
              }
              mat.roughness = Math.max(0.35, (mat.roughness ?? 0.8) - 0.12);
              mat.needsUpdate = true;
            }
          }
        });
        if (this.avatar) this.model.remove(this.avatar);
        this.avatar = avatar;
        this.model.add(avatar);
      },
      undefined,
      (error) => console.warn('Model igrača nije učitan:', error),
    );
  }

  reset() {
    this.position.copy(this.spawn);
    this.velocity.set(0, 0, 0);
    this.grounded = true;
    this.coyote = PLAYER.coyoteTime;
    this.jumpBuffer = 0;
    this.angle = 0; // okrenut prema kameri
    this.targetAngle = 0;
    this.walkPhase = 0;
    this.squash = 0;
    this.lean = 0;
    this.capeAngle = 0.16;
    this.time = 0;

    this.model.position.set(0, 0, 0);
    this.model.rotation.set(0, 0, 0);
    this.model.scale.set(MODEL_SCALE, MODEL_SCALE, MODEL_SCALE);
    this.capePivot.rotation.x = this.capeAngle;

    this.group.position.copy(this.position);
    this.group.rotation.y = this.angle;
  }

  /** Traži skok; ako heroj nije na tlu, zahtjev se kratko pamti (jump buffer). */
  queueJump() {
    this.jumpBuffer = PLAYER.jumpBufferTime;
  }

  /**
   * @param {number} dt sekunde
   * @param {number} moveX željeni smjer u svijetu (X)
   * @param {number} moveZ željeni smjer u svijetu (Z)
   * @returns {{jumped: boolean, landed: number}}
   */
  update(dt, moveX, moveZ) {
    const events = { jumped: false, landed: 0 };

    // Fiksni pod-koraci čine fiziku stabilnom i na nižem FPS-u.
    const steps = Math.min(8, Math.max(1, Math.ceil(dt / (1 / 120))));
    const h = dt / steps;
    for (let s = 0; s < steps; s += 1) {
      this._step(h, moveX, moveZ, events);
    }

    this._animate(dt, events, moveX, moveZ);
    return events;
  }

  _step(h, moveX, moveZ, events) {
    this.jumpBuffer = Math.max(0, this.jumpBuffer - h);
    if (this.grounded) this.coyote = PLAYER.coyoteTime;
    else this.coyote = Math.max(0, this.coyote - h);

    // Ulaz može biti analogan (0..1), npr. s virtualne palice.
    const magnitude = Math.hypot(moveX, moveZ);
    if (magnitude > 1) {
      moveX /= magnitude;
      moveZ /= magnitude;
    }
    const hasInput = magnitude > 0.001;
    const targetX = moveX * PLAYER.speed;
    const targetZ = moveZ * PLAYER.speed;
    const accel = this.grounded
      ? hasInput
        ? PLAYER.groundAccel
        : PLAYER.groundDecel
      : hasInput
        ? PLAYER.airAccel
        : PLAYER.airDecel;

    this.velocity.x = approach(this.velocity.x, targetX, accel * h);
    this.velocity.z = approach(this.velocity.z, targetZ, accel * h);

    // Skok (uz coyote time i jump buffer).
    if (this.jumpBuffer > 0 && this.coyote > 0) {
      this.velocity.y = PLAYER.jumpSpeed;
      this.grounded = false;
      this.coyote = 0;
      this.jumpBuffer = 0;
      events.jumped = true;
    }

    // Horizontalno kretanje sa sudarima.
    this._moveHorizontal(h);

    // Vertikalno kretanje, gravitacija i slijetanje na kocke.
    this._moveVertical(h, events);
  }

  _moveHorizontal(h) {
    const dx = this.velocity.x * h;
    const dz = this.velocity.z * h;
    const distance = Math.hypot(dx, dz);

    const sub = Math.max(1, Math.ceil(distance / 0.14));
    const stepX = dx / sub;
    const stepZ = dz / sub;
    const r = PLAYER.radius;
    let pushX = 0;
    let pushZ = 0;

    for (let i = 0; i < sub; i += 1) {
      this.position.x += stepX;
      this.position.z += stepZ;

      this._resolveHorizontal();
      pushX += this._pushX;
      pushZ += this._pushZ;

      const clampedX = clamp(this.position.x, this.bounds.minX + r, this.bounds.maxX - r);
      const clampedZ = clamp(this.position.z, this.bounds.minZ + r, this.bounds.maxZ - r);
      pushX += clampedX - this.position.x;
      pushZ += clampedZ - this.position.z;
      this.position.x = clampedX;
      this.position.z = clampedZ;
    }

    // Ukloni komponentu brzine koja ide u prepreku (klizanje uz zid).
    const pushLength = Math.hypot(pushX, pushZ);
    if (pushLength > 1e-7) {
      const nx = pushX / pushLength;
      const nz = pushZ / pushLength;
      const intoWall = this.velocity.x * nx + this.velocity.z * nz;
      if (intoWall < 0) {
        this.velocity.x -= intoWall * nx;
        this.velocity.z -= intoWall * nz;
      }
    }
  }

  _resolveHorizontal() {
    const r = PLAYER.radius;
    const feetY = this.position.y;
    const headY = feetY + PLAYER.height;
    let pushX = 0;
    let pushZ = 0;

    for (let iteration = 0; iteration < 2; iteration += 1) {
      for (const box of this.colliders) {
        if (!box.blocksAlways) {
          // Ako su stopala na vrhu (ili tik ispod vrha) kocke, ne blokiraj horizontalno.
          if (feetY >= box.maxY - PLAYER.stepTolerance) continue;
          if (headY <= box.minY + 0.02) continue;
        }

        const closestX = clamp(this.position.x, box.minX, box.maxX);
        const closestZ = clamp(this.position.z, box.minZ, box.maxZ);
        let dx = this.position.x - closestX;
        let dz = this.position.z - closestZ;
        const distSq = dx * dx + dz * dz;

        if (distSq >= r * r) continue;

        if (distSq > 1e-10) {
          const dist = Math.sqrt(distSq);
          const push = r - dist;
          const nx = dx / dist;
          const nz = dz / dist;
          this.position.x += nx * push;
          this.position.z += nz * push;
          pushX += nx * push;
          pushZ += nz * push;
        } else {
          // Središte je unutar kvadra: izbaci ga kroz najbližu stranu.
          const toLeft = this.position.x - (box.minX - r);
          const toRight = box.maxX + r - this.position.x;
          const toNear = this.position.z - (box.minZ - r);
          const toFar = box.maxZ + r - this.position.z;
          const min = Math.min(toLeft, toRight, toNear, toFar);

          if (min === toLeft) {
            this.position.x = box.minX - r;
            pushX -= toLeft;
          } else if (min === toRight) {
            this.position.x = box.maxX + r;
            pushX += toRight;
          } else if (min === toNear) {
            this.position.z = box.minZ - r;
            pushZ -= toNear;
          } else {
            this.position.z = box.maxZ + r;
            pushZ += toFar;
          }
        }
      }
    }

    this._pushX = pushX;
    this._pushZ = pushZ;
  }

  _moveVertical(h, events) {
    const prevY = this.position.y;
    this.velocity.y = Math.max(this.velocity.y - PLAYER.gravity * h, -PLAYER.maxFall);
    const nextY = prevY + this.velocity.y * h;

    if (this.velocity.y <= 0) {
      let support = null;

      // Pod sobe je na y = 0.
      if (nextY <= 0) support = 0;

      for (const box of this.colliders) {
        if (box.blocksAlways) continue;
        if (box.maxY > prevY + 0.06) continue;
        if (support !== null && box.maxY <= support) continue;
        if (nextY > box.maxY + 1e-6) continue;
        if (!circleOverlapsBox(this.position.x, this.position.z, PLAYER.supportRadius, box)) continue;
        support = box.maxY;
      }

      if (support !== null) {
        const wasGrounded = this.grounded;
        const impact = -this.velocity.y;
        this.position.y = support;
        this.velocity.y = 0;
        this.grounded = true;
        this.coyote = PLAYER.coyoteTime;
        if (!wasGrounded && impact > 1.5) {
          events.landed = Math.max(events.landed, impact);
        }
        return;
      }
    }

    this.position.y = nextY;
    this.grounded = false;
  }

  _animate(dt, events, moveX, moveZ) {
    this.time += dt;

    // Skok rastegne, slijetanje spljošti lik.
    if (events.jumped) this.squash = Math.min(this.squash, -0.26);
    if (events.landed > 0) {
      this.squash = Math.min(0.44, Math.max(0, this.squash) + events.landed * 0.024);
    }
    this.squash += (0 - this.squash) * (1 - Math.exp(-dt * 13));

    const speed = Math.hypot(this.velocity.x, this.velocity.z);
    const speedRatio = clamp(speed / PLAYER.speed, 0, 1);
    const moving = this.grounded && speed > 0.25;

    if (moving) {
      this.walkPhase += dt * (speed * 1.25 + 2.0);
    }

    // Njihanje tijela.
    let bob = 0;
    if (moving) bob = Math.abs(Math.sin(this.walkPhase)) * 0.085;
    else if (this.grounded) bob = Math.sin(this.time * 2.1) * 0.012;
    this.model.position.y = bob;

    // Nagib naprijed i lagano ljuljanje u hodu.
    let targetLean;
    if (this.grounded) targetLean = speedRatio * 0.085;
    else targetLean = this.velocity.y > 0 ? -0.075 : 0.045;
    this.lean += (targetLean - this.lean) * (1 - Math.exp(-dt * 10));
    this.model.rotation.x = this.lean;
    this.model.rotation.z = moving ? Math.sin(this.walkPhase) * 0.07 * speedRatio : 0;

    // Okomita deformacija (squash & stretch), sidrena u stopalima.
    const scaleY = clamp(1 - this.squash, 0.62, 1.34);
    const scaleXZ = 1 + this.squash * 0.5;
    this.model.scale.set(scaleXZ * MODEL_SCALE, scaleY * MODEL_SCALE, scaleXZ * MODEL_SCALE);

    // Zakretanje prema smjeru kretanja.
    if (moveX * moveX + moveZ * moveZ > 0.0001) {
      this.targetAngle = Math.atan2(moveX, moveZ);
    }
    let delta = this.targetAngle - this.angle;
    delta = Math.atan2(Math.sin(delta), Math.cos(delta));
    this.angle += delta * (1 - Math.exp(-dt * 18));

    this.group.position.copy(this.position);
    this.group.rotation.y = this.angle;

    // Ogrtač
    const targetCape =
      0.16 +
      speedRatio * 0.34 +
      (this.grounded ? 0 : 0.2) +
      (moving ? Math.sin(this.walkPhase) * 0.035 * speedRatio : Math.sin(this.time * 1.6) * 0.02);
    this.capeAngle += (targetCape - this.capeAngle) * (1 - Math.exp(-dt * 10));
    this.capePivot.rotation.x = this.capeAngle;

    // Oči lagano pulsiraju.
    MATERIALS.eye.emissiveIntensity = 2.5 + Math.sin(this.time * 3.0) * 0.25;
  }
}
