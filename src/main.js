import * as THREE from 'three';
import './style.css';
import { buildRoom } from './world.js';
import { Hero } from './hero.js';
import { Input } from './input.js';
import { unlockAudio, startMusic, startPartyMusic, stopPartyMusic, playTeamsNotify, playPickup, playThrow, playJump, playDeliver, playOfficeCrash, playLimitBurst } from './sound.js';

const canvas = document.getElementById('game');
const errorPanel = document.getElementById('webgl-error');

// Na dodirnim uređajima štedimo GPU: niži DPR i manja shadow mapa.
const COARSE_POINTER = window.matchMedia('(pointer: coarse)').matches;
const MAX_PIXEL_RATIO = COARSE_POINTER ? 1.5 : 2;
const SHADOW_MAP_SIZE = COARSE_POINTER ? 1024 : 2048;

const SKY_NIGHT = 0x0b1b3a;

function showError(title, message) {
  document.body.classList.add('has-error');
  if (!errorPanel) return;
  const heading = errorPanel.querySelector('h2');
  const text = errorPanel.querySelector('p');
  if (heading && title) heading.textContent = title;
  if (text && message) text.textContent = message;
  errorPanel.hidden = false;
}

function boot() {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      stencil: false,
      powerPreference: 'high-performance',
    });
  } catch (error) {
    console.error('WebGL nije dostupan:', error);
    showError(
      'Radionica se ne može pokrenuti',
      'Tvoj preglednik ili uređaj ne podržava WebGL 2. Pokušaj u drugom pregledniku ili uključi hardversko ubrzanje.',
    );
    return;
  }

  // Bez postprocesiranja i bez bloom-a: čist, brz low-poly prikaz.
  renderer.setClearColor(SKY_NIGHT, 1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(SKY_NIGHT);

  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 180);

  // ---------------------------------------------------------------------------
  // JEDINO SVJETLO U SCENI — jedan DirectionalLight s mekom sjenom.
  // (Toplina prozora i ekrana dolazi iz Basic materijala, ne iz dodatnih svjetala.)
  // ---------------------------------------------------------------------------
  const keyLight = new THREE.DirectionalLight(0xffe7c2, 2.45);
  keyLight.position.set(-10, 17, 11);
  keyLight.target.position.set(0, 0, -0.6);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(SHADOW_MAP_SIZE, SHADOW_MAP_SIZE);
  keyLight.shadow.camera.left = -19.5;
  keyLight.shadow.camera.right = 19.5;
  keyLight.shadow.camera.top = 19.5;
  keyLight.shadow.camera.bottom = -19.5;
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 64;
  keyLight.shadow.bias = -0.00025;
  keyLight.shadow.normalBias = 0.04;
  keyLight.shadow.radius = 2.2;
  scene.add(keyLight);
  scene.add(keyLight.target);

  // ---------------------------------------------------------------------------
  // SVIJET I HEROJ
  // ---------------------------------------------------------------------------
  const world = buildRoom(scene);
  const hero = new Hero(scene, world.colliders, world.bounds, world.spawn);

  // ---------------------------------------------------------------------------
  // KAMERA — fiksna, odozgo pod ~55°, cijelo igralište uvijek u kadru.
  // ---------------------------------------------------------------------------
  const CAMERA_YAW = THREE.MathUtils.degToRad(10);
  const CAMERA_PITCH = THREE.MathUtils.degToRad(55);
  const CAMERA_DIR = new THREE.Vector3(
    Math.cos(CAMERA_PITCH) * Math.sin(CAMERA_YAW),
    Math.sin(CAMERA_PITCH),
    Math.cos(CAMERA_PITCH) * Math.cos(CAMERA_YAW),
  ).normalize();
  const CAMERA_FOV_TAN = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
  const camForward = new THREE.Vector3(-Math.sin(CAMERA_YAW), 0, -Math.cos(CAMERA_YAW));
  const camRight = new THREE.Vector3(Math.cos(CAMERA_YAW), 0, -Math.sin(CAMERA_YAW));
  const LOOK_Y = 0.65;

  // Pod se nastavlja u beskraj, pa kadar određujemo oko područja igranja.
  const SLEIGH_FRAME_Z = -0.35;
  const FRAME_POINTS = [
    [-12.6, 0, -9.5],
    [12.6, 0, -9.5],
    [-12.6, 0, 9.4],
    [12.6, 0, 9.4],
    [0, 2.25, SLEIGH_FRAME_Z],
  ].map(([x, y, z]) => new THREE.Vector3(x, y, z));

  const camFocus = new THREE.Vector3();
  const _proj = new THREE.Vector3();
  let camDistance = 38;
  let cameraInitialized = false;

  function measureFraming(fx, fz, distance) {
    camera.position.set(
      fx + CAMERA_DIR.x * distance,
      LOOK_Y + CAMERA_DIR.y * distance,
      fz + CAMERA_DIR.z * distance,
    );
    camera.lookAt(fx, LOOK_Y, fz);
    camera.updateMatrixWorld();

    const bounds = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
    for (const point of FRAME_POINTS) {
      _proj.copy(point).project(camera);
      if (_proj.x < bounds.minX) bounds.minX = _proj.x;
      if (_proj.x > bounds.maxX) bounds.maxX = _proj.x;
      if (_proj.y < bounds.minY) bounds.minY = _proj.y;
      if (_proj.y > bounds.maxY) bounds.maxY = _proj.y;
    }
    return bounds;
  }

  /**
   * Traži najbližu udaljenost i središte pogleda pri kojima cijela radionica
   * stane u kadar. Na portretnim ekranima širina se svjesno orezuje.
   */
  function fitCamera() {
    const aspect = camera.aspect;
    const fullWidth = aspect >= 1.12;
    const bounds = {
      x: fullWidth ? 0.955 : 1.6,
      top: 0.9,
      bottom: 0.875,
    };

    let fx = 0;
    let fz = 0;
    let distance = 38;

    for (let iter = 0; iter < 80; iter += 1) {
      let lo = 10;
      let hi = 140;
      for (let k = 0; k < 40; k += 1) {
        const mid = (lo + hi) / 2;
        const q = measureFraming(fx, fz, mid);
        const fits = Math.max(-q.minX, q.maxX) <= bounds.x && q.maxY <= bounds.top && -q.minY <= bounds.bottom;
        if (fits) hi = mid;
        else lo = mid;
      }
      distance = hi;

      const q = measureFraming(fx, fz, distance);
      const errorX = (q.minX + q.maxX) / 2;
      const errorY = (q.maxY - bounds.top + q.minY + bounds.bottom) / 2;
      if (Math.abs(errorX) < 0.0004 && Math.abs(errorY) < 0.0004) break;

      const scaleX = distance * CAMERA_FOV_TAN * aspect;
      const scaleY = distance * CAMERA_FOV_TAN;
      const shiftRight = errorX * scaleX * 0.5;
      const shiftForward = (errorY * scaleY * 0.5) / Math.sin(CAMERA_PITCH);
      fx += camRight.x * shiftRight + camForward.x * shiftForward;
      fz += camRight.z * shiftRight + camForward.z * shiftForward;
    }

    camFocus.set(fx, LOOK_Y, fz);
    baseFocus.copy(camFocus);
    followFocus.copy(camFocus);
    camDistance = distance;
  }

  const baseFocus = new THREE.Vector3();
  const followFocus = new THREE.Vector3();

  function placeCamera() {
    camera.position.set(
      followFocus.x + CAMERA_DIR.x * camDistance,
      followFocus.y + CAMERA_DIR.y * camDistance,
      followFocus.z + CAMERA_DIR.z * camDistance,
    );
    camera.lookAt(followFocus.x, followFocus.y, followFocus.z);
  }

  function resize() {
    const width = Math.max(1, window.innerWidth);
    const height = Math.max(1, window.innerHeight);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));
    renderer.setSize(width, height, false);

    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    fitCamera();
    placeCamera();
    cameraInitialized = true;
  }

  window.addEventListener('resize', resize);

  // ---------------------------------------------------------------------------
  // INPUT
  // ---------------------------------------------------------------------------
  const input = new Input({
    joystick: document.getElementById('joystick'),
    knob: document.getElementById('joystick-knob'),
    jumpButton: document.getElementById('jump-button'),
  });

  // ---------------------------------------------------------------------------
  // PETLJA
  // ---------------------------------------------------------------------------
  resize();

  let lastTime = performance.now();
  let elapsed = 0;

  // Combo nakon isporuke poklona u kolica.
  const comboToast = document.getElementById('combo-toast');
  const comboLabel = document.getElementById('combo-label');
  const comboCountEl = document.getElementById('combo-count');
  const comboTimerFill = document.getElementById('combo-timer-fill');
  const COMBO_TEXT = ['developed', 'ready to test', 'in testing', 'ready to deploy', 'done'];
  const COMBO_DURATION = 5;
  let comboCount = 0;
  let comboTimer = 0;

  // Teams notifikacije kad padne novi task.
  const teamsFeed = document.getElementById('teams-feed');
  const AVATAR_COLORS = ['#6b5bd2', '#0f7b6c', '#c4314b', '#0b6a9c', '#9a5b13', '#5c5c66'];
  const MAX_NOTIFICATIONS = 4;

  function pushTeamsNotification({ name, text, boss = false }) {
    playTeamsNotify();
    if (!teamsFeed) return;
    while (teamsFeed.children.length >= MAX_NOTIFICATIONS) {
      teamsFeed.removeChild(teamsFeed.firstElementChild);
    }
    const initials = name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('');
    let hash = 0;
    for (let i = 0; i < name.length; i += 1) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
    const avatarColor = AVATAR_COLORS[hash % AVATAR_COLORS.length];

    const toast = document.createElement('div');
    toast.className = boss ? 'teams-toast is-boss' : 'teams-toast';
    const avatar = document.createElement('div');
    avatar.className = 'teams-avatar';
    avatar.style.background = avatarColor;
    avatar.textContent = initials;
    const body = document.createElement('div');
    body.className = 'teams-body';
    const meta = document.createElement('div');
    meta.className = 'teams-meta';
    const nameEl = document.createElement('span');
    nameEl.className = 'teams-name';
    nameEl.textContent = name;
    const timeEl = document.createElement('span');
    timeEl.className = 'teams-time';
    timeEl.textContent = 'upravo sad';
    meta.append(nameEl, timeEl);
    const textEl = document.createElement('div');
    textEl.className = 'teams-text';
    textEl.textContent = text;
    const appEl = document.createElement('div');
    appEl.className = 'teams-app';
    appEl.textContent = boss ? 'Microsoft Teams · BOSS' : 'Microsoft Teams';
    body.append(meta, textEl, appEl);
    toast.append(avatar, body);
    teamsFeed.appendChild(toast);

    const remove = () => {
      if (!toast.isConnected) return;
      toast.classList.add('is-out');
      setTimeout(() => toast.remove(), 280);
    };
    const timeout = setTimeout(remove, 4500);
    toast.addEventListener('click', remove);
  }

  unlockAudio();
  startMusic();
  world.onSpawn(pushTeamsNotification);

  // Boss eventi: email po sredini ekrana.
  const bossEmail = document.getElementById('boss-email');
  const bossEmailFrom = document.getElementById('boss-email-from');
  const bossEmailSubject = document.getElementById('boss-email-subject');
  const bossEmailSign = document.getElementById('boss-email-sign');
  let bossEmailTimeout = null;

  function pushBossEmail({ name, text }) {
    playTeamsNotify();
    if (!bossEmail) return;
    bossEmailFrom.textContent = name;
    bossEmailSubject.textContent = text;
    bossEmailSign.textContent = name;
    bossEmail.hidden = false;
    bossEmail.classList.remove('is-pop', 'is-out');
    void bossEmail.offsetWidth;
    bossEmail.classList.add('is-pop');
    clearTimeout(bossEmailTimeout);
    // 1 s na ekranu, pa odleti.
    bossEmailTimeout = setTimeout(() => {
      bossEmail.classList.add('is-out');
      bossEmailTimeout = setTimeout(() => {
        bossEmail.hidden = true;
        bossEmail.classList.remove('is-out', 'is-pop');
      }, 430);
    }, 1000);
  }

  world.onBoss(pushBossEmail);

  const partyOverlay = document.getElementById('party-overlay');
  let partyTimeout = null;
  const partyTestBtn = document.getElementById('party-test-btn');
  if (partyTestBtn) {
    partyTestBtn.addEventListener('click', () => world.testParty());
  }

  world.onParty(() => {
    startPartyMusic();
    if (!partyOverlay) return;
    partyOverlay.hidden = false;
    clearTimeout(partyTimeout);
    partyTimeout = setTimeout(() => {
      partyOverlay.hidden = true;
      stopPartyMusic();
    }, 5000);
  });

  // Score i odbrojavanje (2:00).
  const hudScore = document.getElementById('hud-score');
  const hudTime = document.getElementById('hud-time');
  let score = 0;
  let timeLeft = 30;
  let lastShownSecond = -1;
  let deliveredCount = 0;
  let expiredCount = 0;
  let maxCombo = 0;
  let ended = false;
  let ending = false;
  let endAnimTime = 0;
  let paused = false;
  let pauseTimer = 0;
  let finishTimes = [];

  const reviewOverlay = document.getElementById('review-overlay');
  const reviewAgain = document.getElementById('review-again');
  if (reviewAgain) reviewAgain.addEventListener('click', () => window.location.reload());

  // Povijest godina (localStorage) — svaka odigrana godina se pamti.
  const HISTORY_KEY = 'ma-necemo-deployat-history';
  function loadHistory() {
    try {
      const raw = window.localStorage.getItem(HISTORY_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  function saveHistory(history) {
    try {
      window.localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
    } catch {
      // localStorage nije dostupan
    }
  }
  function renderHistoryChart(history, currentYear) {
    const chart = document.getElementById('review-chart');
    if (!chart) return;
    chart.textContent = '';
    const shown = history.slice(-12);
    if (shown.length === 0) return;
    const NS = 'http://www.w3.org/2000/svg';
    const W = Math.max(320, shown.length * 46);
    const H = 96;
    const padL = 22;
    const padR = 16;
    const padT = 14;
    const padB = 20;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const maxScore = Math.max(1, ...shown.map((h) => Number(h.score) || 0));
    const xAt = (i) => (shown.length === 1 ? padL + plotW / 2 : padL + (i * plotW) / (shown.length - 1));
    const yAt = (score) => padT + plotH - (Math.max(0, Number(score) || 0) / maxScore) * plotH;

    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    svg.setAttribute('class', 'review-line-svg');

    // osnovna linija
    const axis = document.createElementNS(NS, 'line');
    axis.setAttribute('x1', padL);
    axis.setAttribute('x2', W - padR);
    axis.setAttribute('y1', padT + plotH);
    axis.setAttribute('y2', padT + plotH);
    axis.setAttribute('class', 'review-line-axis');
    svg.appendChild(axis);

    // linija
    const points = shown.map((entry, i) => `${xAt(i).toFixed(1)},${yAt(entry.score).toFixed(1)}`).join(' ');
    if (shown.length > 1) {
      const polyline = document.createElementNS(NS, 'polyline');
      polyline.setAttribute('points', points);
      polyline.setAttribute('class', 'review-line-path');
      svg.appendChild(polyline);
    }

    // točke + oznake
    shown.forEach((entry, i) => {
      const x = xAt(i);
      const y = yAt(entry.score);
      const isCurrent = entry.year === currentYear;
      const dot = document.createElementNS(NS, 'circle');
      dot.setAttribute('cx', x);
      dot.setAttribute('cy', y);
      dot.setAttribute('r', isCurrent ? 4.2 : 3.2);
      dot.setAttribute('class', isCurrent ? 'review-line-dot is-current' : 'review-line-dot');
      const tip = document.createElementNS(NS, 'title');
      tip.textContent = `Godina ${entry.year}: ${entry.score} bodova`;
      dot.appendChild(tip);
      svg.appendChild(dot);

      const value = document.createElementNS(NS, 'text');
      value.setAttribute('x', x);
      value.setAttribute('y', Math.max(9, y - 8));
      value.setAttribute('text-anchor', 'middle');
      value.setAttribute('class', isCurrent ? 'review-line-value is-current' : 'review-line-value');
      value.textContent = String(entry.score);
      svg.appendChild(value);

      const label = document.createElementNS(NS, 'text');
      label.setAttribute('x', x);
      label.setAttribute('y', H - 5);
      label.setAttribute('text-anchor', 'middle');
      label.setAttribute('class', isCurrent ? 'review-line-label is-current' : 'review-line-label');
      label.textContent = String(entry.year);
      svg.appendChild(label);
    });

    chart.appendChild(svg);
  }

  function endGame() {
    if (ended) return;
    ended = true;
    let grade;
    let comment;
    if (score >= 40) {
      grade = 'Exceptional — čist deploy';
      comment = 'Saonice su poletjele bez ijednog incidenta. Povišica je već u pošti.';
    } else if (score >= 25) {
      grade = 'Exceeds expectations';
      comment = 'Featurei su u produkciji, bugovi u backlogu. Odlična godina.';
    } else if (score >= 12) {
      grade = 'Meets expectations';
      comment = 'Ništa nije eksplodiralo u produkciji. To je uspjeh.';
    } else if (score >= 1) {
      grade = 'Needs improvement';
      comment = 'Nešto je ipak otišlo u produkciju. Vidimo se na sljedećem sprintu.';
    } else {
      grade = 'PIP';
      comment = 'Nula taskova u produkciji. Team building u Vodicama te čeka.';
    }
    const set = (id, text) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(text);
    };
    set('review-grade', grade);
    set('review-score', score);
    set('review-delivered', deliveredCount);
    set('review-combo', maxCombo);
    set('review-expired', expiredCount);
    set('review-comment', comment);

    // Zapiši ovu godinu i nacrtaj graf svih godina.
    const history = loadHistory();
    const year = history.length + 1;
    history.push({
      year,
      score,
      delivered: deliveredCount,
      maxCombo,
      expired: expiredCount,
      grade,
    });
    saveHistory(history);
    set('review-sub', `Radionica · Saonice u produkciji · Godina ${year}`);
    renderHistoryChart(history, year);

    if (reviewOverlay) reviewOverlay.hidden = false;
    if (comboToast) comboToast.hidden = true;
    if (bossEmail) bossEmail.hidden = true;
    stopPartyMusic();
  }

  function renderTime() {
    const total = Math.max(0, Math.ceil(timeLeft));
    if (total === lastShownSecond) return;
    lastShownSecond = total;
    const m = Math.floor(total / 60);
    const sec = total % 60;
    if (hudTime) hudTime.textContent = `${m}:${String(sec).padStart(2, '0')}`;
  }
  renderTime();

  // Misteriozni progress: 5 završenih taskova (ubačenih u košaru) unutar 10 s.
  const mysteryFill = document.getElementById('mystery-fill');
  const FINISH_WINDOW = 10;
  const FINISH_TARGET = 5;
  let limitBurstQueued = false;

  world.onPickup(playPickup);

  function resetCombo() {
    comboCount = 0;
    comboTimer = 0;
    if (comboToast) comboToast.hidden = true;
    if (comboLabel) comboLabel.style.setProperty('--combo-scale', '1');
  }

  world.onExpire(() => {
    expiredCount += 1;
    score = Math.max(0, score - 1);
    if (hudScore) hudScore.textContent = String(score);
    resetCombo();
  });

  world.onDeliver((gift) => {
    const prevTier = comboCount > 0 ? Math.min(Math.floor((comboCount - 1) / 5), COMBO_TEXT.length - 1) : -1;
    // 2 ili 3 poklona bačena odjednom = 2x / 3x bodova.
    score += gift && gift.batchSize ? gift.batchSize : 1;
    deliveredCount += 1;
    if (hudScore) hudScore.textContent = String(score);
    comboCount += 1;
    comboTimer = COMBO_DURATION;
    maxCombo = Math.max(maxCombo, comboCount);
    const tier = Math.min(Math.floor((comboCount - 1) / 5), COMBO_TEXT.length - 1);
    playDeliver(prevTier >= 0 && tier !== prevTier);
    if (comboToast) {
      comboToast.hidden = false;
      comboLabel.textContent = COMBO_TEXT[tier];
      comboCountEl.textContent = `×${comboCount}`;
      // Tekst raste s kombom (do ~2.3×).
      const scale = 1 + Math.min(comboCount - 1, 24) * 0.055;
      comboLabel.style.setProperty('--combo-scale', scale.toFixed(2));
      comboToast.classList.remove('is-pop');
      void comboToast.offsetWidth;
      comboToast.classList.add('is-pop');
    }
    if (comboTimerFill) {
      comboTimerFill.style.transition = 'none';
      comboTimerFill.style.transform = 'scaleX(1)';
      void comboTimerFill.offsetWidth;
      comboTimerFill.style.transition = `transform ${COMBO_DURATION}s linear`;
      comboTimerFill.style.transform = 'scaleX(0)';
    }

    // Misteriozni bar + AI limit: jedini limit je pun bar —
    // 5 završenih taskova (ubačenih u košaru) unutar 10 s.
    finishTimes.push(elapsed);
    finishTimes = finishTimes.filter((t) => elapsed - t <= FINISH_WINDOW);
    if (finishTimes.length >= FINISH_TARGET && !paused && !ending && !ended) {
      finishTimes = [];
      limitBurstQueued = true;
    }
  });

  // Pomoćno za bacanje poklona: gdje miš pokazuje na tlu.
  const throwRaycaster = new THREE.Raycaster();
  const throwPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const throwNdc = new THREE.Vector2();
  const throwHit = new THREE.Vector3();

  function getThrowDirection() {
    throwNdc.set(input.pointerNdcX, input.pointerNdcY);
    throwRaycaster.setFromCamera(throwNdc, camera);
    let dx = Math.sin(hero.angle);
    let dz = Math.cos(hero.angle);
    if (throwRaycaster.ray.intersectPlane(throwPlane, throwHit)) {
      dx = throwHit.x - hero.position.x;
      dz = throwHit.z - hero.position.z;
      if (dx * dx + dz * dz < 0.04) {
        dx = Math.sin(hero.angle);
        dz = Math.cos(hero.angle);
      }
    }
    return { dx, dz };
  }

  // Start menu: igra kreće tek na "Igraj".
  let started = false;
  const startBtn = document.getElementById('start-game');
  const characterCards = Array.from(document.querySelectorAll('.character-card'));

  for (const card of characterCards) {
    card.addEventListener('click', () => {
      for (const other of characterCards) {
        other.classList.toggle('is-selected', other === card);
        other.setAttribute('aria-checked', other === card ? 'true' : 'false');
      }
      hero.setModel(card.dataset.model);
      playPickup();
    });
  }

  function startGame() {
    if (started) return;
    started = true;
    lastTime = performance.now();
    document.body.classList.add('is-ready');
  }
  if (startBtn) startBtn.addEventListener('click', startGame);

  function frame(now) {
    const dt = Math.min(0.1, Math.max(0.0005, (now - lastTime) / 1000));
    lastTime = now;

    if (!started || ended) {
      renderer.render(scene, camera);
      requestAnimationFrame(frame);
      return;
    }

    if (paused) {
      pauseTimer -= dt;
      if (pauseTimer <= 0) paused = false;
      renderer.render(scene, camera);
      requestAnimationFrame(frame);
      return;
    }

    elapsed += dt;

    if (finishTimes.length > 0) {
      finishTimes = finishTimes.filter((t) => elapsed - t <= FINISH_WINDOW);
    }
    if (mysteryFill) {
      mysteryFill.style.transform = `scaleX(${Math.min(1, finishTimes.length / FINISH_TARGET).toFixed(3)})`;
    }

    if (timeLeft > 0) {
      timeLeft = Math.max(0, timeLeft - dt);
      renderTime();
      if (timeLeft <= 0) {
        ending = true;
        endAnimTime = 0;
        world.startEndSequence();
        playOfficeCrash();
        if (comboToast) comboToast.hidden = true;
        if (bossEmail) bossEmail.hidden = true;
        stopPartyMusic();
      }
    }

    if (ending) {
      endAnimTime += dt;
      world.update(dt, elapsed, hero);
      placeCamera();
      // kratki tresak kamere pri udaru
      const shake = Math.max(0, 1 - endAnimTime / 1.1) * 0.35;
      if (shake > 0.001) {
        camera.position.x += (Math.random() - 0.5) * shake;
        camera.position.y += (Math.random() - 0.5) * shake * 0.6;
        camera.position.z += (Math.random() - 0.5) * shake;
      }
      renderer.render(scene, camera);
      if (endAnimTime >= 2.7) {
        ending = false;
        endGame();
      }
      requestAnimationFrame(frame);
      return;
    }

    if (comboTimer > 0) {
      comboTimer -= dt;
      if (comboTimer <= 0) resetCombo();
    }

    if (input.consumeReset()) hero.reset();
    if (input.consumeJump()) hero.queueJump();
    input.tickThrow(dt);
    const throwPower = input.consumeThrow();
    if (throwPower !== null && world.carried.length > 0) {
      const aim = getThrowDirection();
      world.throwAll(hero, aim.dx, aim.dz, throwPower);
      playThrow();
    }

    const local = input.getMove();
    const moveX = camRight.x * local.x + camForward.x * local.y;
    const moveZ = camRight.z * local.x + camForward.z * local.y;

    const heroEvents = hero.update(dt, moveX, moveZ);
    if (heroEvents.jumped) playJump();
    world.update(dt, elapsed, hero);

    if (limitBurstQueued) {
      limitBurstQueued = false;
      if (mysteryFill) mysteryFill.style.transform = 'scaleX(0)';
      world.explodeAllGifts();
      playLimitBurst();
      pushBossEmail({ name: 'Sistem', text: '5h limit reached' });
      paused = true;
      pauseTimer = 2.0;
    }

    // Dok držiš miš: prikaži luk i točku sletanja za trenutnu snagu.
    if (input.throwHeld && world.carried.length > 0) {
      const aim = getThrowDirection();
      world.previewThrow(hero, aim.dx, aim.dz, input.getThrowPower());
    } else {
      world.hideThrowPreview();
    }

    // Kamera se samo malo pomakne u smjeru heroja (najviše 5% ekrana).
    const dx = hero.position.x - baseFocus.x;
    const dz = hero.position.z - baseFocus.z;
    const rightAmt = dx * camRight.x + dz * camRight.z;
    const forwardAmt = dx * camForward.x + dz * camForward.z;
    const viewW = 2 * camDistance * CAMERA_FOV_TAN * camera.aspect;
    const viewH = (2 * camDistance * CAMERA_FOV_TAN) / Math.sin(CAMERA_PITCH);
    // 0 u sredini, 1 na rubu kadra → pomak raste do 5% ekrana.
    const nx = Math.max(-1, Math.min(1, rightAmt / (viewW / 2)));
    const nf = Math.max(-1, Math.min(1, forwardAmt / (viewH / 2)));
    const offRight = nx * 0.05 * viewW;
    const offForward = nf * 0.05 * viewH;
    const targetX = baseFocus.x + camRight.x * offRight + camForward.x * offForward;
    const targetZ = baseFocus.z + camRight.z * offRight + camForward.z * offForward;
    const k = 1 - Math.exp(-6 * dt);
    followFocus.x += (targetX - followFocus.x) * k;
    followFocus.z += (targetZ - followFocus.z) * k;
    camFocus.copy(followFocus);
    placeCamera();
    keyLight.position.set(followFocus.x - 10, 17, followFocus.z + 11);
    keyLight.target.position.set(followFocus.x, 0, followFocus.z - 0.6);

    renderer.render(scene, camera);

    requestAnimationFrame(frame);
  }

  requestAnimationFrame((now) => {
    lastTime = now;
    frame(now);
  });

  if (import.meta.env.DEV) {
    window.__KOCKA__ = {
      THREE,
      hero,
      world,
      camera,
      input,
      renderer,
      scene,
      keyLight,
      cameraInfo() {
        return {
          camDistance,
          camFocus: camFocus.toArray(),
          camPosition: camera.position.toArray(),
          initialized: cameraInitialized,
        };
      },
    };
  }
}

try {
  boot();
} catch (error) {
  console.error('Neočekivana greška pri pokretanju igre:', error);
  showError(
    'Nešto je pošlo po zlu',
    'Radionica se nije mogla pokrenuti. Osvježi stranicu i pokušaj ponovno.',
  );
}
