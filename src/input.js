const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const LEFT_KEYS = new Set(['KeyA', 'ArrowLeft']);
const RIGHT_KEYS = new Set(['KeyD', 'ArrowRight']);
const UP_KEYS = new Set(['KeyW', 'ArrowUp']);
const DOWN_KEYS = new Set(['KeyS', 'ArrowDown']);

export class Input {
  constructor({ joystick, knob, jumpButton }) {
    this.keys = new Set();
    this.jumpQueued = false;
    this.resetQueued = false;
    this.throwHeld = false;
    this.throwTime = 0;
    this.throwPower = null; // postavi se na otpuštanje (0..1)
    this.pointerNdcX = 0;
    this.pointerNdcY = 0;
    this.touchX = 0;
    this.touchY = 0;
    this._move = { x: 0, y: 0 };
    this._cancelJoystick = () => {};

    this._bindKeyboard();
    this._bindTouch(joystick, knob, jumpButton);
  }

  _bindKeyboard() {
    window.addEventListener('keydown', (event) => {
      if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
      if (event.repeat) return;

      if (event.code === 'Space') {
        this.jumpQueued = true;
        this.keys.add(event.code);
        return;
      }
      if (event.code === 'KeyR') {
        this.resetQueued = true;
        return;
      }
      this.keys.add(event.code);
    });

    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.code);
    });

    const updatePointer = (event) => {
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      this.pointerNdcX = (event.clientX / w) * 2 - 1;
      this.pointerNdcY = -(event.clientY / h) * 2 + 1;
    };

    window.addEventListener('pointerdown', (event) => {
      updatePointer(event);
      if (event.button !== 0) return;
      if (event.target && event.target.closest && event.target.closest('#joystick, #jump-button, #party-test-btn, .character-card, #start-game')) return;
      this.throwHeld = true;
      this.throwTime = 0;
    });
    window.addEventListener('pointermove', updatePointer);
    const endThrow = (event) => {
      if (event.button !== 0 || !this.throwHeld) return;
      updatePointer(event);
      this.throwPower = Math.min(1, Math.max(0, this.throwTime / 0.8));
      this.throwHeld = false;
    };
    window.addEventListener('pointerup', endThrow);
    window.addEventListener('pointercancel', (event) => {
      if (event.pointerType === 'mouse') endThrow(event);
      else this.throwHeld = false;
    });

    window.addEventListener('blur', () => this.releaseAll());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.releaseAll();
    });
  }

  _bindTouch(joystick, knob, jumpButton) {
    if (!joystick || !knob || !jumpButton) return;

    let pointerId = null;

    const updateFromEvent = (event) => {
      const rect = joystick.getBoundingClientRect();
      const max = rect.width * 0.31;
      if (max <= 0) return;

      let dx = event.clientX - (rect.left + rect.width / 2);
      let dy = event.clientY - (rect.top + rect.height / 2);
      const length = Math.hypot(dx, dy);
      if (length > max) {
        dx = (dx / length) * max;
        dy = (dy / length) * max;
      }

      knob.style.transform = `translate(calc(-50% + ${dx.toFixed(1)}px), calc(-50% + ${dy.toFixed(1)}px))`;

      const nx = dx / max;
      const ny = -dy / max;
      const nlen = Math.hypot(nx, ny);
      const deadZone = 0.16;

      if (nlen <= deadZone) {
        this.touchX = 0;
        this.touchY = 0;
        return;
      }

      const scaled = Math.min(1, (nlen - deadZone) / (1 - deadZone)) / nlen;
      this.touchX = nx * scaled;
      this.touchY = ny * scaled;
    };

    const resetJoystick = () => {
      pointerId = null;
      this.touchX = 0;
      this.touchY = 0;
      knob.style.transform = 'translate(-50%, -50%)';
      joystick.classList.remove('is-active');
    };

    this._cancelJoystick = () => {
      if (pointerId !== null) {
        const id = pointerId;
        pointerId = null;
        try {
          joystick.releasePointerCapture(id);
        } catch {
          // pointer capture već može biti oslobođen
        }
      }
      this.touchX = 0;
      this.touchY = 0;
      knob.style.transform = 'translate(-50%, -50%)';
      joystick.classList.remove('is-active');
    };

    joystick.addEventListener('pointerdown', (event) => {
      if (pointerId !== null) return;
      event.preventDefault();
      pointerId = event.pointerId;
      try {
        joystick.setPointerCapture(pointerId);
      } catch {
        // nije kritično
      }
      joystick.classList.add('is-active');
      updateFromEvent(event);
    });

    joystick.addEventListener('pointermove', (event) => {
      if (pointerId === null || event.pointerId !== pointerId) return;
      event.preventDefault();
      updateFromEvent(event);
    });

    const endJoystick = (event) => {
      if (pointerId === null || event.pointerId !== pointerId) return;
      resetJoystick();
    };
    joystick.addEventListener('pointerup', endJoystick);
    joystick.addEventListener('pointercancel', endJoystick);
    joystick.addEventListener('lostpointercapture', (event) => {
      if (pointerId !== null && event.pointerId === pointerId) resetJoystick();
    });
    joystick.addEventListener('contextmenu', (event) => event.preventDefault());

    const pressJump = (event) => {
      event.preventDefault();
      try {
        jumpButton.setPointerCapture(event.pointerId);
      } catch {
        // nije kritično
      }
      jumpButton.classList.add('is-pressed');
      this.jumpQueued = true;
    };
    const releaseJump = () => {
      jumpButton.classList.remove('is-pressed');
    };

    jumpButton.addEventListener('pointerdown', pressJump);
    jumpButton.addEventListener('pointerup', releaseJump);
    jumpButton.addEventListener('pointercancel', releaseJump);
    jumpButton.addEventListener('lostpointercapture', releaseJump);
    jumpButton.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  releaseAll() {
    this.keys.clear();
    this._cancelJoystick();
    this.throwHeld = false;
    this.throwTime = 0;
  }

  /** Napredak držanja miša (0..1) dok se puni bacanje. */
  tickThrow(dt) {
    if (this.throwHeld) this.throwTime = Math.min(0.8, this.throwTime + dt);
  }

  /** Trenutna snaga punjenja (0..1) dok držiš tipku. */
  getThrowPower() {
    return Math.min(1, Math.max(0, this.throwTime / 0.8));
  }

  /** Vraća snagu bacanja (0..1) ako je tipka upravo otpuštena, inače null. */
  consumeThrow() {
    if (this.throwPower === null) return null;
    const power = this.throwPower;
    this.throwPower = null;
    return power;
  }

  /**
   * Vraća smjer u lokalnom koordinatnom sustavu ekrana:
   * x = desno (+1), y = naprijed / prema gore na ekranu (+1).
   */
  getMove() {
    let x = 0;
    let y = 0;

    for (const code of this.keys) {
      if (LEFT_KEYS.has(code)) x -= 1;
      else if (RIGHT_KEYS.has(code)) x += 1;
      else if (UP_KEYS.has(code)) y += 1;
      else if (DOWN_KEYS.has(code)) y -= 1;
    }

    x += this.touchX;
    y += this.touchY;

    x = clamp(x, -1, 1);
    y = clamp(y, -1, 1);
    const length = Math.hypot(x, y);
    if (length > 1) {
      x /= length;
      y /= length;
    }

    this._move.x = x;
    this._move.y = y;
    return this._move;
  }

  consumeJump() {
    if (!this.jumpQueued) return false;
    this.jumpQueued = false;
    return true;
  }

  consumeReset() {
    if (!this.resetQueued) return false;
    this.resetQueued = false;
    return true;
  }
}
