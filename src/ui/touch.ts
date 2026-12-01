import { Input } from '../game/input';

export interface TouchContext {
  board: boolean;
  disembark: boolean;
  climb: boolean;
  swim: boolean;
}

export interface TouchCooldowns {
  /** 0 = pronto, 1 = recarga cheia */
  attack: number;
  dash: number;
  item: number;
  ability: number;
  kai: number;
  defend: number;
}

/**
 * Cluster de ações (canto inferior direito) + joystick (canto inferior esquerdo).
 * Toque e teclado disparam os mesmos códigos (F ataque, R defesa, C rolamento, Espaço, E, 1, Q, K).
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
  onContext: (kind: 'board' | 'disembark' | 'climb' | 'swim', down: boolean) => void = () => {};

  constructor(private input: Input, lookSens = 1.65) {
    this.root = document.createElement('div');
    this.root.id = 'touch';
    this.root.innerHTML = `
      <div class="t-zone t-left"></div><div class="t-zone t-right"></div>
      <div class="t-stick"><div class="t-knob"></div></div>
      <div class="t-context">
        <button class="t-pill" data-ctx="board" hidden>🛶 Embarcar</button>
        <button class="t-pill" data-ctx="disembark" hidden>⚓ Descer</button>
        <button class="t-pill" data-ctx="climb" hidden>🧗 Escalar</button>
        <button class="t-pill" data-ctx="swim" hidden>🏊 Nadar</button>
      </div>
      <div class="t-cluster">
        <button class="t-btn t-kai" data-k="KeyK" aria-label="Chamar Kai">${ring()}<span class="t-ico">🐕</span><span class="t-sub">Kai</span></button>
        <button class="t-btn t-def" data-k="KeyR" aria-label="Defender">${ring()}<span class="t-ico">🛡️</span><span class="t-sub">Defesa</span></button>
        <button class="t-btn t-dash" data-k="KeyC" aria-label="Rolamento">${ring()}<span class="t-ico">💫</span><span class="t-sub">Rolê</span></button>
        <button class="t-btn t-pulse" data-k="KeyQ" aria-label="Pulso de Ernesto">${ring()}<span class="t-ico">🧭</span><span class="t-sub">Pulso</span></button>
        <button class="t-btn t-jump" data-k="Space" aria-label="Saltar"><span class="t-ico">⤒</span><span class="t-sub">Pulo</span></button>
        <button class="t-btn t-atk" data-k="KeyF" aria-label="Atacar">${ring()}<span class="t-ico">⚔️</span><span class="t-sub">Ataque</span></button>
        <button class="t-btn t-drink" data-k="Digit1" aria-label="Item" hidden>${ring()}<span class="t-ico">💧</span><span class="t-sub">0/3</span></button>
        <button class="t-btn t-act" data-k="KeyE" aria-label="Interagir"><span class="t-ico">✋</span><span class="t-sub">Ação</span></button>
      </div>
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
      this.stickBase.style.left = `${e.clientX - 52}px`;
      this.stickBase.style.top = `${e.clientY - 52}px`;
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
      if ((e.target as HTMLElement).closest('.t-btn, .t-pill, .t-cluster, .t-context')) return;
      this.lookId = e.pointerId;
      right.setPointerCapture(e.pointerId);
      this.lookLast = { x: e.clientX, y: e.clientY };
    });
    right.addEventListener('pointermove', e => {
      if (e.pointerId !== this.lookId) return;
      input.look((e.clientX - this.lookLast.x) * lookSens, (e.clientY - this.lookLast.y) * lookSens);
      this.lookLast = { x: e.clientX, y: e.clientY };
    });
    const endLook = (e: PointerEvent) => { if (e.pointerId === this.lookId) this.lookId = null; };
    right.addEventListener('pointerup', endLook);
    right.addEventListener('pointercancel', endLook);

    this.root.querySelectorAll<HTMLButtonElement>('.t-btn').forEach(b => {
      b.addEventListener('pointerdown', e => {
        notifyTouch();
        e.preventDefault();
        e.stopPropagation();
        const k = b.dataset.k;
        if (!k) return;
        input.hold(k, true);
        b.classList.add('active');
      });
      const up = () => {
        const k = b.dataset.k;
        if (k) { input.hold(k, false); b.classList.remove('active'); }
      };
      b.addEventListener('pointerup', up);
      b.addEventListener('pointercancel', up);
      b.addEventListener('pointerleave', up);
    });

    this.root.querySelectorAll<HTMLButtonElement>('.t-pill').forEach(b => {
      const kind = b.dataset.ctx as 'board' | 'disembark' | 'climb' | 'swim';
      b.addEventListener('pointerdown', e => {
        notifyTouch();
        e.preventDefault();
        e.stopPropagation();
        b.classList.add('active');
        if (kind === 'board' || kind === 'disembark') this.onContext(kind, true);
        else this.onContext(kind, true);
      });
      const up = () => {
        b.classList.remove('active');
        if (kind === 'climb' || kind === 'swim') this.onContext(kind, false);
      };
      b.addEventListener('pointerup', up);
      b.addEventListener('pointercancel', up);
      b.addEventListener('pointerleave', up);
    });
  }

  private moveStick(x: number, y: number) {
    let dx = x - this.stickOrigin.x, dy = y - this.stickOrigin.y;
    const r = Math.hypot(dx, dy), max = 44;
    if (r > max) { dx = (dx / r) * max; dy = (dy / r) * max; }
    this.stickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    this.input.stick.x = dx / max;
    this.input.stick.y = -dy / max;
  }

  setActionHint(label: string | null) {
    this.actBtn.classList.toggle('ready', !!label);
    this.actSub.textContent = label ?? 'Ação';
  }

  setDrink(hasCanteen: boolean, current: number, max: number) {
    this.drinkBtn.hidden = !hasCanteen;
    this.drinkSub.textContent = `${current}/${max}`;
  }

  setContext(ctx: TouchContext) {
    const pill = (name: string, on: boolean) => {
      const el = this.root.querySelector<HTMLButtonElement>(`[data-ctx="${name}"]`);
      if (el) el.hidden = !on;
    };
    pill('board', ctx.board);
    pill('disembark', ctx.disembark);
    pill('climb', ctx.climb);
    pill('swim', ctx.swim);
  }

  setCooldowns(cd: TouchCooldowns) {
    this.paintRing('.t-atk', cd.attack);
    this.paintRing('.t-dash', cd.dash);
    this.paintRing('.t-drink', cd.item);
    this.paintRing('.t-pulse', cd.ability);
    this.paintRing('.t-kai', cd.kai);
    this.paintRing('.t-def', cd.defend);
  }

  private paintRing(sel: string, fraction: number) {
    const btn = this.root.querySelector<HTMLButtonElement>(sel);
    const circle = btn?.querySelector('circle');
    if (!btn || !circle) return;
    const f = Math.max(0, Math.min(1, fraction));
    circle.style.strokeDashoffset = String(100.5 * (1 - f));
    btn.classList.toggle('cooling', f > 0.04 && sel !== '.t-def');
  }

  show(v: boolean) { this.root.hidden = !v; }
  setCanoe(on: boolean) { this.root.classList.toggle('canoe', on); }
}

function ring() {
  return `<svg class="t-cd" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="16" /></svg>`;
}
