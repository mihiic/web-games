export type MoveHint = "keyboard" | "hold" | "tilt";

const MOVE_KEYS = new Set(["ArrowLeft", "ArrowRight", "KeyA", "KeyD"]);
const LEFT_KEYS = ["ArrowLeft", "KeyA"];
const RIGHT_KEYS = ["ArrowRight", "KeyD"];

/** Tilt must exceed this to leave the center rest position. */
const TILT_DEADZONE_DEG = 2;
/** Extra tilt beyond the deadzone that maps to full speed. */
const TILT_FULL_DEG = 20;
/** How long to wait for the first usable sensor reading before falling back. */
const TILT_WAIT_MS = 1800;

type OrientationPermission = "granted" | "denied";

interface OrientationEventConstructor {
  requestPermission?: () => Promise<OrientationPermission>;
}

interface ControlsOptions {
  onHintChange?: (hint: MoveHint) => void;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * All player input in one place:
 * - keyboard arrows / A-D on desktop,
 * - press-and-hold on the left or right half of the stage (touch and mouse),
 * - device tilt on phones when the sensor is available and permitted.
 *
 * Keyboard and pointer input always win over tilt, so holding a side of the
 * screen works as a fallback even when tilt is active.
 */
export class Controls {
  private readonly canvas: HTMLCanvasElement;
  private readonly onHintChange?: (hint: MoveHint) => void;
  private readonly isMobileLike: boolean;
  private readonly orientationCtor: OrientationEventConstructor | undefined;

  private readonly keys = new Set<string>();
  private readonly pointers = new Map<number, -1 | 1>();

  private tiltState: "off" | "pending" | "active" = "off";
  private tiltValue = 0;
  private tiltNeutralGamma = 0;
  private needsCalibration = false;
  private tiltSession = 0;
  private tiltTimeoutId = 0;
  private tiltListening = false;
  private lastHint: MoveHint | null = null;

  constructor(canvas: HTMLCanvasElement, options: ControlsOptions = {}) {
    this.canvas = canvas;
    this.onHintChange = options.onHintChange;
    this.isMobileLike =
      window.matchMedia("(pointer: coarse)").matches ||
      /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    this.orientationCtor = (
      window as Window & {
        DeviceOrientationEvent?: typeof DeviceOrientationEvent;
      }
    ).DeviceOrientationEvent as OrientationEventConstructor | undefined;

    window.addEventListener("keydown", this.handleKeyDown);
    window.addEventListener("keyup", this.handleKeyUp);
    window.addEventListener("blur", this.handleBlur);
    window.addEventListener("orientationchange", this.handleOrientationChange);

    canvas.addEventListener("pointerdown", this.handlePointerDown);
    canvas.addEventListener("pointermove", this.handlePointerMove);
    canvas.addEventListener("pointerup", this.handlePointerUp);
    canvas.addEventListener("pointercancel", this.handlePointerUp);
    canvas.addEventListener("lostpointercapture", this.handlePointerUp);
  }

  /** Current steering value, -1 = left, 1 = right. */
  get move(): number {
    const digital = clamp(this.keyDirection() + this.pointerDirection(), -1, 1);
    if (digital !== 0) return digital;
    return this.tiltState === "active" ? this.tiltValue : 0;
  }

  get hint(): MoveHint {
    if (this.tiltState === "active") return "tilt";
    return this.isMobileLike ? "hold" : "keyboard";
  }

  get isTiltActive(): boolean {
    return this.tiltState === "active";
  }

  /**
   * Begin listening for device tilt. On iOS this asks for motion permission,
   * so it MUST be called synchronously from a click/tap handler.
   */
  startTilt(): void {
    this.clearTiltState();
    const Ctor = this.orientationCtor;

    if (
      !Ctor ||
      !this.isMobileLike ||
      !window.isSecureContext ||
      typeof window.DeviceOrientationEvent === "undefined"
    ) {
      this.notifyHint();
      return;
    }

    const session = ++this.tiltSession;

    const listen = (): void => {
      if (session !== this.tiltSession) return;

      this.tiltState = "pending";
      this.tiltValue = 0;
      this.needsCalibration = true;
      window.addEventListener("deviceorientation", this.handleOrientation);
      this.tiltListening = true;
      window.clearTimeout(this.tiltTimeoutId);
      this.tiltTimeoutId = window.setTimeout(() => {
        if (session !== this.tiltSession) return;
        if (this.tiltState !== "active") {
          this.detachOrientation();
          this.tiltState = "off";
          this.tiltValue = 0;
          this.notifyHint();
        }
      }, TILT_WAIT_MS);
    };

    if (typeof Ctor.requestPermission === "function") {
      let permission: Promise<OrientationPermission>;
      try {
        permission = Ctor.requestPermission.call(Ctor);
      } catch {
        this.notifyHint();
        return;
      }

      permission
        .then((result) => {
          if (session !== this.tiltSession) return;
          if (result === "granted") {
            listen();
          } else {
            this.tiltState = "off";
            this.notifyHint();
          }
        })
        .catch(() => {
          if (session !== this.tiltSession) return;
          this.tiltState = "off";
          this.notifyHint();
        });
    } else {
      listen();
    }
  }

  /** Stop using the tilt sensor (called when a round ends). */
  stopTilt(): void {
    this.clearTiltState();
    this.notifyHint();
  }

  /** Clear held inputs without stopping an active tilt sensor. */
  reset(): void {
    this.keys.clear();
    this.pointers.clear();
    this.tiltValue = 0;
  }

  destroy(): void {
    this.tiltSession++;
    this.clearTiltState();

    window.removeEventListener("keydown", this.handleKeyDown);
    window.removeEventListener("keyup", this.handleKeyUp);
    window.removeEventListener("blur", this.handleBlur);
    window.removeEventListener("orientationchange", this.handleOrientationChange);

    this.canvas.removeEventListener("pointerdown", this.handlePointerDown);
    this.canvas.removeEventListener("pointermove", this.handlePointerMove);
    this.canvas.removeEventListener("pointerup", this.handlePointerUp);
    this.canvas.removeEventListener("pointercancel", this.handlePointerUp);
    this.canvas.removeEventListener(
      "lostpointercapture",
      this.handlePointerUp,
    );
  }

  private clearTiltState(): void {
    this.tiltSession++;
    window.clearTimeout(this.tiltTimeoutId);
    this.tiltTimeoutId = 0;
    this.detachOrientation();
    this.tiltState = "off";
    this.tiltValue = 0;
    this.needsCalibration = false;
  }

  private detachOrientation(): void {
    if (!this.tiltListening) return;
    window.removeEventListener("deviceorientation", this.handleOrientation);
    this.tiltListening = false;
  }

  private notifyHint(): void {
    const hint = this.hint;
    if (hint === this.lastHint) return;
    this.lastHint = hint;
    this.onHintChange?.(hint);
  }

  private keyDirection(): number {
    const left = LEFT_KEYS.some((code) => this.keys.has(code));
    const right = RIGHT_KEYS.some((code) => this.keys.has(code));
    return (right ? 1 : 0) - (left ? 1 : 0);
  }

  private pointerDirection(): number {
    let direction = 0;
    for (const value of this.pointers.values()) {
      direction += value;
    }
    return direction;
  }

  private directionAt(clientX: number): -1 | 1 {
    const rect = this.canvas.getBoundingClientRect();
    return clientX < rect.left + rect.width / 2 ? -1 : 1;
  }

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (!MOVE_KEYS.has(event.code)) return;

    this.keys.add(event.code);
    if (event.code === "ArrowLeft" || event.code === "ArrowRight") {
      event.preventDefault();
    }
  };

  private readonly handleKeyUp = (event: KeyboardEvent): void => {
    this.keys.delete(event.code);
  };

  private readonly handleBlur = (): void => {
    this.keys.clear();
    this.pointers.clear();
  };

  private readonly handleOrientationChange = (): void => {
    if (this.tiltState === "off") return;
    this.needsCalibration = true;
    this.tiltValue = 0;
  };

  private readonly handlePointerDown = (event: PointerEvent): void => {
    if (event.pointerType === "mouse" && event.button !== 0) return;

    this.pointers.set(event.pointerId, this.directionAt(event.clientX));
    try {
      this.canvas.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture is optional; the held input still works without it.
    }
    event.preventDefault();
  };

  private readonly handlePointerMove = (event: PointerEvent): void => {
    if (!this.pointers.has(event.pointerId)) return;
    this.pointers.set(event.pointerId, this.directionAt(event.clientX));
  };

  private readonly handlePointerUp = (event: PointerEvent): void => {
    this.pointers.delete(event.pointerId);
  };

  private readonly handleOrientation = (event: DeviceOrientationEvent): void => {
    if (this.tiltState === "off") return;

    const gamma = event.gamma;
    if (typeof gamma !== "number" || !Number.isFinite(gamma)) return;

    if (this.needsCalibration || this.tiltState === "pending") {
      this.tiltNeutralGamma = gamma;
      this.needsCalibration = false;
      this.tiltState = "active";
      this.tiltValue = 0;
      this.notifyHint();
      return;
    }

    const delta = gamma - this.tiltNeutralGamma;
    const magnitude = Math.abs(delta);

    if (magnitude <= TILT_DEADZONE_DEG) {
      this.tiltValue = 0;
      return;
    }

    const normalized = Math.min(
      1,
      (magnitude - TILT_DEADZONE_DEG) / TILT_FULL_DEG,
    );
    this.tiltValue = Math.sign(delta) * normalized;
  };
}
