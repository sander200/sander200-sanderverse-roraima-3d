/** Entrada unificada: teclado + ratón + controles táctiles (joystick virtual y botones). */
export class Input {
  keys = new Set<string>();
  pressed = new Set<string>();
  mouseDX = 0; mouseDY = 0;
  wheel = 0;
  locked = false;
  /** eje virtual del joystick táctil: x = derecha, y = adelante (−1..1) */
  stick = { x: 0, y: 0 };
  virtualHeld = new Set<string>();
  lastLookTime = 0;
  constructor(private el: HTMLElement) {
    window.addEventListener('keydown', e => {
      if (e.code === 'Tab' || e.code === 'Space') e.preventDefault();
      if (!this.keys.has(e.code)) this.pressed.add(e.code);
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', e => this.keys.delete(e.code));
    window.addEventListener('blur', () => { this.keys.clear(); this.virtualHeld.clear(); this.stick.x = this.stick.y = 0; });
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === this.el; });
    window.addEventListener('mousemove', e => {
      if (this.locked) this.look(e.movementX, e.movementY);
      else if (e.buttons === 1 && e.target === this.el) this.look(e.movementX, e.movementY);
    });
    el.addEventListener('wheel', e => { this.wheel += Math.sign(e.deltaY); }, { passive: true });
  }
  look(dx: number, dy: number) { this.mouseDX += dx; this.mouseDY += dy; this.lastLookTime = performance.now(); }
  lock() { if (!this.locked) this.el.requestPointerLock?.()?.catch?.(() => {}); }
  unlock() { if (this.locked) document.exitPointerLock(); }
  down(code: string) { return this.keys.has(code) || this.virtualHeld.has(code); }
  hit(code: string) { return this.pressed.has(code); }
  /** pulsación sintética (botones táctiles) */
  tap(code: string) { this.pressed.add(code); }
  hold(code: string, on: boolean) { if (on) { if (!this.virtualHeld.has(code)) this.pressed.add(code); this.virtualHeld.add(code); } else this.virtualHeld.delete(code); }
  /** adelante/derecha combinando teclado y joystick */
  axis() {
    let f = (this.down('KeyW') || this.down('ArrowUp') ? 1 : 0) - (this.down('KeyS') || this.down('ArrowDown') ? 1 : 0);
    let s = (this.down('KeyD') || this.down('ArrowRight') ? 1 : 0) - (this.down('KeyA') || this.down('ArrowLeft') ? 1 : 0);
    if (Math.abs(this.stick.x) > 0.12 || Math.abs(this.stick.y) > 0.12) { f = this.stick.y; s = this.stick.x; }
    return { f, s, mag: Math.min(1, Math.hypot(f, s)) };
  }
  endFrame() { this.pressed.clear(); this.mouseDX = 0; this.mouseDY = 0; this.wheel = 0; }
}
