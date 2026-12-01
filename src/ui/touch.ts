import { Input } from '../game/input';

/**
 * Controles táctiles optimizados para móvil y iPhone (Safari / PWA pantalla completa):
 * - Joystick dinámico a la izquierda + cámara fluida a la derecha.
 * - Arco ergonómico para el pulgar derecho: Acción contextual (con etiqueta), Saltar, Correr, Pulso (Q) y Cantimplora (1).
 * - Barra compacta superior con Diario, Mochila, Foto, Ciclo del cielo y Pausa respetando safe-area-inset.
 */
export class TouchControls {
  root: HTMLDivElement;
  private stickBase: HTMLDivElement;
  private stickKnob: HTMLDivElement;
  private actBtn: HTMLButtonElement;
  private actSub: HTMLSpanElement;
  private drinkBtn: HTMLButtonElement;
  private drinkSub: HTMLSpanElement;
  private stickId: number | null = null;
  private stickOrigin = { x: 0, y: 0 };
  private lookId: number | null = null;
  private lookLast = { x: 0, y: 0 };
  sprintOn = false;
  onFirstTouch?: () => void;

  constructor(private input: Input, lookSens = 1.65) {
    this.root = document.createElement('div');
    this.root.id = 'touch';
    this.root.innerHTML = `
      <div class="t-zone t-left"></div><div class="t-zone t-right"></div>
      <div class="t-stick"><div class="t-knob"></div></div>
      <button class="t-btn t-act" data-k="KeyE" aria-label="Acción"><span class="t-ico">✋</span><span class="t-sub">Acción</span></button>
      <button class="t-btn t-jump" data-k="Space" aria-label="Saltar"><span class="t-ico">⤒</span><span class="t-sub">Saltar</span></button>
      <button class="t-btn t-run" data-toggle="run" aria-label="Correr"><span class="t-ico">🏃</span><span class="t-sub">Correr</span></button>
      <button class="t-btn t-pulse" data-k="KeyQ" aria-label="Pulso de Ernesto"><span class="t-ico">🧭</span><span class="t-sub">Pulso</span></button>
      <button class="t-btn t-drink" data-k="Digit1" aria-label="Beber agua" hidden><span class="t-ico">💧</span><span class="t-sub">0/3</span></button>
      <div class="t-top-bar">
        <button class="t-btn t-small" data-k="KeyJ" aria-label="Diario de Viaje">📖</button>
        <button class="t-btn t-small" data-k="Tab" aria-label="Mochila y Galería">🎒</button>
        <button class="t-btn t-small" data-k="KeyP" aria-label="Modo Foto">📷</button>
        <button class="t-btn t-small" data-k="KeyT" aria-label="Ciclo del cielo">🌅</button>
        <button class="t-btn t-small" data-k="Escape" aria-label="Pausa">❚❚</button>
      </div>`;
    document.body.appendChild(this.root);
    this.stickBase = this.root.querySelector('.t-stick')!;
    this.stickKnob = this.root.querySelector('.t-knob')!;
    this.actBtn = this.root.querySelector('.t-act')!;
    this.actSub = this.actBtn.querySelector('.t-sub')!;
    this.drinkBtn = this.root.querySelector('.t-drink')!;
    this.drinkSub = this.drinkBtn.querySelector('.t-sub')!;
    const left = this.root.querySelector<HTMLDivElement>('.t-left')!;
    const right = this.root.querySelector<HTMLDivElement>('.t-right')!;

    let unlocked = false;
    const notifyTouch = () => {
      if (unlocked) return;
      unlocked = true;
      this.onFirstTouch?.();
    };

    left.addEventListener('pointerdown', e => {
      notifyTouch();
      if (this.stickId !== null) return;
      this.stickId = e.pointerId;
      left.setPointerCapture(e.pointerId);
      this.stickOrigin = { x: e.clientX, y: e.clientY };
      this.stickBase.style.left = `${e.clientX - 60}px`;
      this.stickBase.style.top = `${e.clientY - 60}px`;
      this.stickBase.classList.add('on');
      this.moveStick(e.clientX, e.clientY);
    });
    left.addEventListener('pointermove', e => {
      if (e.pointerId === this.stickId) this.moveStick(e.clientX, e.clientY);
    });
    const endStick = (e: PointerEvent) => {
      if (e.pointerId !== this.stickId) return;
      this.stickId = null;
      input.stick.x = input.stick.y = 0;
      this.stickKnob.style.transform = 'translate(0,0)';
      this.stickBase.classList.remove('on');
    };
    left.addEventListener('pointerup', endStick);
    left.addEventListener('pointercancel', endStick);

    right.addEventListener('pointerdown', e => {
      notifyTouch();
      if (this.lookId !== null) return;
      this.lookId = e.pointerId;
      right.setPointerCapture(e.pointerId);
      this.lookLast = { x: e.clientX, y: e.clientY };
    });
    right.addEventListener('pointermove', e => {
      if (e.pointerId !== this.lookId) return;
      input.look((e.clientX - this.lookLast.x) * lookSens, (e.clientY - this.lookLast.y) * lookSens);
      this.lookLast = { x: e.clientX, y: e.clientY };
    });
    const endLook = (e: PointerEvent) => {
      if (e.pointerId === this.lookId) this.lookId = null;
    };
    right.addEventListener('pointerup', endLook);
    right.addEventListener('pointercancel', endLook);

    this.root.querySelectorAll<HTMLButtonElement>('.t-btn').forEach(b => {
      b.addEventListener('pointerdown', e => {
        notifyTouch();
        e.preventDefault();
        e.stopPropagation();
        if (b.dataset.toggle === 'run') {
          this.sprintOn = !this.sprintOn;
          b.classList.toggle('active', this.sprintOn);
          input.hold('ShiftLeft', this.sprintOn);
          return;
        }
        const k = b.dataset.k!;
        input.hold(k, true);
        b.classList.add('active');
      });
      const up = () => {
        const k = b.dataset.k;
        if (k) {
          input.hold(k, false);
          b.classList.remove('active');
        }
      };
      b.addEventListener('pointerup', up);
      b.addEventListener('pointercancel', up);
      b.addEventListener('pointerleave', up);
    });
  }

  private moveStick(x: number, y: number) {
    let dx = x - this.stickOrigin.x, dy = y - this.stickOrigin.y;
    const r = Math.hypot(dx, dy), max = 50;
    if (r > max) { dx = (dx / r) * max; dy = (dy / r) * max; }
    this.stickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    this.input.stick.x = dx / max;
    this.input.stick.y = -dy / max;
  }

  setActionHint(label: string | null) {
    this.actBtn.classList.toggle('ready', !!label);
    this.actSub.textContent = label ?? 'Acción';
  }

  setDrink(hasCanteen: boolean, current: number, max: number) {
    this.drinkBtn.hidden = !hasCanteen;
    this.drinkSub.textContent = `${current}/${max}`;
  }

  show(v: boolean) { this.root.hidden = !v; }
  setCanoe(on: boolean) { this.root.classList.toggle('canoe', on); }
}
