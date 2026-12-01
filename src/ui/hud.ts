import { GALLERY, ANIME_ARTWORKS, OUTFITS, MAIN_MISSION, CONTROLS, TOUCH_HELP, JOURNAL_ENTRIES, ACHIEVEMENTS, type AchievementDef } from '../data/content';
import { speak } from '../game/voices';
import { STORY_RELICS, MAWARI_TRIALS } from '../world/expedition';
import type { SaveData } from '../game/state';
import type { ActiveContextHint } from '../game/hints';
import { WORLD_SIZE } from '../world/layout';
import { ATTRACTIONS } from '../world/landmarks';

const $ = <T extends HTMLElement = HTMLElement>(sel: string) => document.querySelector(sel) as T;

export class HUD {
  private map = $<HTMLCanvasElement>('#minimap');
  private mapImg: HTMLCanvasElement | null = null;
  showMap = true;
  private dlgQueue: { who: string; text: string; voiceId?: string }[] = [];
  private dlgDone: (() => void) | null = null;
  private dlgTimer = 0;
  dialogueOpen = false;
  panelOpen = false;
  private tab = 'galeria';
  private journalFilter: 'all' | 'poi' | 'mision' = 'all';
  private lastHintKey = '';
  onOutfit: (id: string) => void = () => {};
  onDeletePhoto: (id: string) => void = () => {};
  onDismissHint: () => void = () => {};
  onHintPulse: () => void = () => {};

  offerOpen = false;
  private offerCb: ((id: string) => void) | null = null;
  private offerIds: string[] = [];
  constructor() {
    $('#dialogue').addEventListener('click', () => { if (!this.choiceOpen) this.advance(); });
    $('#quest-fold')?.addEventListener('pointerdown', e => {
      e.stopPropagation();
      this.questFolded = !this.questFolded;
      $('#objectives').classList.toggle('collapsed', this.questFolded);
      const fold = $('#quest-fold');
      if (fold) fold.textContent = this.questFolded ? '▸' : '▾';
    });
    document.querySelectorAll<HTMLButtonElement>('.tabs button[data-tab]').forEach(b =>
      b.addEventListener('click', () => { this.tab = b.dataset.tab!; if (this.lastSave) this.renderPanelTab(this.lastSave); }));
  }

  setMapImage(img: HTMLCanvasElement) { this.mapImg = img; }
  show(v: boolean) { $('#hud').hidden = !v; }

  questFolded = false;
  /** Missão principal, compacta e dobrável. O parque continua andando. */
  quest(view: { title: string; step: string; detail: string }) {
    const box = $('#objectives');
    box.classList.remove('free');
    box.classList.toggle('collapsed', this.questFolded);
    $('.mission-title').textContent = view.title;
    $('.mission-obj').textContent = view.step;
    $('.mission-side').textContent = view.detail;
    $('.mission-dist').textContent = '';
    const fold = $('#quest-fold');
    if (fold) fold.textContent = this.questFolded ? '▸' : '▾';
  }

  /** Linha mínima antiga. */
  explore(line: string) {
    this.quest({ title: 'Canaima', step: line, detail: '' });
  }

  objectives(save: SaveData) {
    const objs = MAIN_MISSION.objectives;
    const done = save.objective >= objs.length;
    const rel = (save.relics ?? []).length;
    const tri = (save.trials ?? []).length;
    $('.mission-title').textContent = MAIN_MISSION.title;
    $('.mission-obj').textContent = done ? 'Capítulo completado · Explora libremente' : objs[save.objective].text;
    $('.mission-side').textContent = `📷 ${save.gallery.length}/${GALLERY.length} · 🧭 Pistas ${rel}/${STORY_RELICS.length} · ⚡ Pruebas ${tri}/${MAWARI_TRIALS.length}`;
  }

  trialHud(active: { name: string; remaining: number; collected: number; total: number } | null) {
    const el = $('#trial-hud');
    if (!active) { el.hidden = true; return; }
    el.hidden = false;
    el.innerHTML = `⚡ <b>${active.name}</b> · Aros <b>${active.collected}/${active.total}</b> · ⏱ <b>${Math.max(0, active.remaining).toFixed(1)} s</b>`;
  }

  contextHint(hint: ActiveContextHint | null) {
    const el = $('#context-hint');
    if (!hint) {
      if (this.lastHintKey !== '') {
        el.hidden = true;
        this.lastHintKey = '';
      }
      return;
    }
    const metaText =
      hint.distance !== null
        ? `🧭 ${hint.direction ? `${hint.direction} · ` : ''}${hint.distance < 8 ? 'Muy cerca' : `${Math.round(hint.distance)} m`}`
        : '🧭 Explora la zona';
    const key = `${hint.objectiveId}:${hint.tier}`;
    if (key !== this.lastHintKey) {
      this.lastHintKey = key;
      el.hidden = false;
      el.classList.toggle('tier-2', hint.tier === 2);
      el.innerHTML = `<div class="hint-head">
          <div class="hint-title">💡 ${hint.title}</div>
          <button type="button" class="hint-close" title="Ocultar sugerencia">✕</button>
        </div>
        <div class="hint-text">${hint.text}</div>
        <div class="hint-foot">
          <span class="hint-meta">${metaText}</span>
          <button type="button" class="hint-pulse" title="Lanzar Pulso de Ernesto">🧭 Pulso</button>
        </div>`;
      el.querySelector<HTMLButtonElement>('.hint-close')?.addEventListener('click', ev => {
        ev.stopPropagation();
        this.onDismissHint();
      });
      el.querySelector<HTMLButtonElement>('.hint-pulse')?.addEventListener('click', ev => {
        ev.stopPropagation();
        this.onHintPulse();
      });
    } else {
      const metaEl = el.querySelector<HTMLElement>('.hint-meta');
      if (metaEl && metaEl.textContent !== metaText) metaEl.textContent = metaText;
    }
  }

  distance(m: number | null) {
    const el = $('.mission-dist');
    el.textContent = m === null ? '' : m < 8 ? 'Aquí' : `${Math.round(m)} m`;
  }

  vitals(stamina: number, max: number, icons: string[], health = 100, healthMax = 100) {
    const f = $('#stamina-fill');
    f.style.width = `${(stamina / max) * 100}%`;
    f.classList.toggle('low', stamina / max < 0.25);
    const h = $('#health-fill');
    if (h) {
      h.style.width = `${(health / healthMax) * 100}%`;
      h.classList.toggle('low', health / healthMax < 0.3);
    }
    $('#status-icons').textContent = icons.join('   ');
  }

  challenge(text: string | null) {
    const el = $('#challenge');
    if (!el) return;
    if (!text) { el.hidden = true; return; }
    el.hidden = false;
    el.textContent = text;
  }

  prompt(text: string | null) {
    const p = $('#prompt');
    if (!text) { p.hidden = true; return; }
    p.hidden = false; p.innerHTML = text;
  }

  /** Escolha que não trava o passo. */
  offer(who: string, text: string, options: { id: string; label: string }[], cb: (id: string) => void) {
    this.offerCb = cb;
    this.offerIds = options.slice(0, 3).map(o => o.id);
    this.offerOpen = true;
    const card = $('#choice-card');
    card.hidden = false;
    card.querySelector('.who')!.textContent = who;
    card.querySelector('.text')!.textContent = text;
    const box = card.querySelector('.opts')!;
    box.innerHTML = '';
    options.slice(0, 3).forEach((o, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = `${i + 1}. ${o.label}`;
      b.addEventListener('pointerdown', e => {
        e.stopPropagation();
        this.pickOffer(o.id);
      });
      box.appendChild(b);
    });
  }

  pickOfferIndex(i: number) {
    const id = this.offerIds[i];
    if (id) this.pickOffer(id);
  }

  pickOffer(id: string) {
    if (!this.offerOpen) return;
    const cb = this.offerCb;
    this.offerOpen = false;
    this.offerCb = null;
    $('#choice-card').hidden = true;
    cb?.(id);
  }

  toast(text: string, ms = 4200) {
    const el = document.createElement('div');
    el.className = 'toast'; el.innerHTML = text;
    el.addEventListener('pointerdown', e => { e.stopPropagation(); el.remove(); });
    $('#toasts').appendChild(el);
    setTimeout(() => el.remove(), ms);
  }

  kaComment(text: string, ms = 3800) {
    const host = $('#ka-comments');
    while (host.children.length >= 1) host.firstElementChild?.remove();
    const el = document.createElement('div');
    el.className = 'ka-comment';
    el.innerHTML = `<span class="ka-badge">KA</span><span class="ka-text">${text}</span>`;
    el.addEventListener('click', () => el.remove());
    host.appendChild(el);
    setTimeout(() => el.remove(), ms);
  }

  location(name: string) {
    const l = $('#location');
    l.textContent = name; l.classList.add('show');
    setTimeout(() => l.classList.remove('show'), 3200);
  }

  achievement(ach: AchievementDef) {
    const host = $('#achievement-banners');
    const el = document.createElement('div');
    el.className = 'ach-banner';
    el.innerHTML = `<div class="ach-ico">${ach.icon}</div>
      <div>
        <div class="ach-kicker">🏆 Logro desbloqueado · ${ach.category}</div>
        <div class="ach-title">${ach.title}</div>
        <div class="ach-desc">${ach.desc}</div>
      </div>`;
    host.appendChild(el);
    setTimeout(() => el.remove(), 5200);
  }

  minimap(px: number, pz: number, yaw: number, marks: { x: number; z: number; color: string }[]) {
    this.map.hidden = !this.showMap;
    if (!this.showMap || !this.mapImg) return;
    const ctx = this.map.getContext('2d')!;
    const S = this.map.width, zoom = 3.2; // área visible ≈ WORLD/zoom
    const view = WORLD_SIZE / zoom;
    ctx.save();
    ctx.clearRect(0, 0, S, S);
    ctx.beginPath(); ctx.arc(S / 2, S / 2, S / 2, 0, Math.PI * 2); ctx.clip();
    const u = ((px + WORLD_SIZE / 2) / WORLD_SIZE) * this.mapImg.width;
    const v = ((pz + WORLD_SIZE / 2) / WORLD_SIZE) * this.mapImg.height;
    const src = (view / WORLD_SIZE) * this.mapImg.width;
    ctx.drawImage(this.mapImg, u - src / 2, v - src / 2, src, src, 0, 0, S, S);
    const toMap = (x: number, z: number) => [S / 2 + ((x - px) / view) * S, S / 2 + ((z - pz) / view) * S];
    for (const m of marks) {
      let [mx, my] = toMap(m.x, m.z);
      const dx = mx - S / 2, dy = my - S / 2, r = Math.hypot(dx, dy);
      if (r > S / 2 - 8) { mx = S / 2 + (dx / r) * (S / 2 - 8); my = S / 2 + (dy / r) * (S / 2 - 8); }
      ctx.fillStyle = m.color; ctx.beginPath(); ctx.arc(mx, my, 5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#000'; ctx.stroke();
    }
    ctx.translate(S / 2, S / 2); ctx.rotate(-yaw + Math.PI);
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(6, 7); ctx.lineTo(0, 3); ctx.lineTo(-6, 7); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  private clearDlgTimer() {
    if (this.dlgTimer) { clearTimeout(this.dlgTimer); this.dlgTimer = 0; }
  }
  dialogue(lines: { who: string; text: string; voiceId?: string }[], done?: () => void) {
    this.clearDlgTimer();
    this.dlgQueue = [...lines];
    this.dlgDone = done ?? null;
    this.dialogueOpen = true;
    document.body.classList.add('dlg-open');
    $('#dialogue').hidden = false;
    this.advance();
  }
  choiceOpen = false;
  private choiceCb: ((i: number) => void) | null = null;
  /** decisión: varias opciones; el resultado cambia la historia */
  choice(who: string, prompt: string, options: string[], cb: (i: number) => void) {
    this.clearDlgTimer();
    this.choiceOpen = true; this.dialogueOpen = true; this.choiceCb = cb;
    document.body.classList.add('dlg-open');
    const dlg = $('#dialogue'); dlg.hidden = false; dlg.classList.add('choosing');
    $('#dialogue .who').textContent = who;
    $('#dialogue .text').textContent = prompt;
    let box = dlg.querySelector('.choices') as HTMLElement | null;
    if (!box) { box = document.createElement('div'); box.className = 'choices'; dlg.insertBefore(box, dlg.querySelector('.hint')); }
    box.innerHTML = '';
    options.forEach((o, i) => {
      const b = document.createElement('button'); b.innerHTML = `<span class="k">${i + 1}</span> ${o}`;
      b.addEventListener('click', ev => { ev.stopPropagation(); this.pick(i); });
      box!.appendChild(b);
    });
  }
  pick(i: number) {
    if (!this.choiceOpen) return;
    const cb = this.choiceCb; this.choiceOpen = false; this.choiceCb = null; this.dialogueOpen = false;
    document.body.classList.remove('dlg-open');
    const dlg = $('#dialogue'); dlg.classList.remove('choosing'); dlg.hidden = true;
    const box = dlg.querySelector('.choices'); if (box) box.innerHTML = '';
    cb?.(i);
  }
  advance() {
    this.clearDlgTimer();
    const next = this.dlgQueue.shift();
    if (!next) {
      $('#dialogue').hidden = true; this.dialogueOpen = false;
      document.body.classList.remove('dlg-open');
      const d = this.dlgDone; this.dlgDone = null; d?.();
      return;
    }
    $('#dialogue .who').textContent = next.who;
    $('#dialogue .text').textContent = next.text;
    if (next.voiceId) void speak(next.voiceId, next.text);
    const portrait = $('#dlg-portrait');
    if (portrait) portrait.hidden = !/sander/i.test(next.who);
    if (!this.choiceOpen) this.dlgTimer = window.setTimeout(() => this.advance(), 4200);
  }

  private lastSave: SaveData | null = null;
  openPanel(save: SaveData, tab?: string) {
    this.panelOpen = true; this.lastSave = save;
    if (tab) this.tab = tab;
    $('#panel').hidden = false;
    this.renderPanelTab(save);
  }
  closePanel() { this.panelOpen = false; $('#panel').hidden = true; }

  renderPanelTab(save: SaveData) {
    this.lastSave = save;
    document.querySelectorAll<HTMLButtonElement>('.tabs button[data-tab]').forEach(b => b.classList.toggle('active', b.dataset.tab === this.tab));
    const c = $('#tab-content');
    if (this.tab === 'galeria') {
      const photos = [...(save.photos ?? [])].reverse();
      const openLightbox = (src: string, title: string, meta: string) => {
        const lb = $('#photo-lightbox');
        lb.hidden = false;
        lb.innerHTML = `<img src="${src}" alt="${title}" referrerpolicy="no-referrer" />
          <div class="lb-meta">${meta}</div>
          <button type="button" class="primary" id="lb-close">Cerrar vista</button>`;
        (lb.querySelector('#lb-close') as HTMLButtonElement).onclick = () => { lb.hidden = true; };
        lb.onclick = ev => { if (ev.target === lb) lb.hidden = true; };
      };

      c.innerHTML = `<div class="section-heading" style="margin-top:0;padding-top:0;border-top:none"><span>Postales Anime · Salto Ángel y Gran Sabana</span><span class="journal-count">${ANIME_ARTWORKS.length} ilustraciones</span></div>
      <div class="anime-grid">${ANIME_ARTWORKS.map(a => `<div class="card anime-card">
        <img src="${a.image}" alt="${a.title}" data-anime-lb="${a.id}" referrerpolicy="no-referrer" />
        <div class="kind">${a.location}</div>
        <h4>${a.title}</h4>
        <p>${a.caption}</p>
      </div>`).join('')}</div>
      <div class="section-heading"><span>Hallazgos de expedición</span><span class="journal-count">${save.gallery.length} / ${GALLERY.length}</span></div>
      <div class="grid">${GALLERY.map(g => {
        const has = save.gallery.includes(g.id);
        return `<div class="card ${has ? '' : 'locked'}">
          <img class="gallery-art" src="${g.image}" alt="${has ? g.name : 'Hallazgo bloqueado'}" ${has ? `data-gallery-lb="${g.id}"` : ''} referrerpolicy="no-referrer" />
          <div class="kind">${g.kind}</div><h4>${has ? g.name : '???'}</h4><p>${has ? g.desc : 'Aún no lo encuentras. Explora con calma.'}</p>${has ? `<p class="stats">${g.dato}</p>` : ''}</div>`;
      }).join('')}</div>
      <div class="section-heading"><span>Tus capturas del Modo Foto</span><span class="journal-count">${photos.length} guardadas</span></div>
      ${photos.length
        ? `<div class="grid">${photos.map(p => `<div class="card photo-card">
            <img src="${p.dataUrl}" alt="${p.location}" data-lightbox="${p.id}" referrerpolicy="no-referrer" />
            <div class="kind">${p.filterName} · Bokeh ${p.bokeh}%</div>
            <h4>${p.location}</h4>
            <div class="photo-card-foot">
              <span class="stats" style="margin:0">${new Date(p.takenAt).toLocaleDateString()}</span>
              <button type="button" class="photo-del" data-del-photo="${p.id}">Eliminar</button>
            </div>
          </div>`).join('')}</div>`
        : '<p class="note">Pulsa <b>P</b> durante el juego para abrir el Modo Foto, ajustar el bokeh y aplicar filtros de atardecer de los tepuyes.</p>'}
      <p class="note">Llévate solo fotos, deja solo huellas. En la vida real, extraer cristales, plantas o animales de los tepuyes está prohibido por ley.</p>`;

      c.querySelectorAll<HTMLImageElement>('[data-anime-lb]').forEach(img => {
        img.onclick = () => {
          const art = ANIME_ARTWORKS.find(x => x.id === img.dataset.animeLb);
          if (art) openLightbox(art.image, art.title, `${art.title} · ${art.location}`);
        };
      });
      c.querySelectorAll<HTMLImageElement>('[data-gallery-lb]').forEach(img => {
        img.onclick = () => {
          const g = GALLERY.find(x => x.id === img.dataset.galleryLb);
          if (g) openLightbox(g.image, g.name, `${g.name} · ${g.kind}`);
        };
      });
      c.querySelectorAll<HTMLImageElement>('[data-lightbox]').forEach(img => {
        img.onclick = () => {
          const ph = photos.find(x => x.id === img.dataset.lightbox);
          if (ph) openLightbox(ph.dataUrl, ph.location, `${ph.location} · Filtro: ${ph.filterName} · Bokeh ${ph.bokeh}%`);
        };
      });
      c.querySelectorAll<HTMLButtonElement>('[data-del-photo]').forEach(btn => {
        btn.onclick = () => {
          this.onDeletePhoto(btn.dataset.delPhoto!);
          this.renderPanelTab(this.lastSave!);
        };
      });
    } else if (this.tab === 'diario') {
      const allDefs = Object.values(JOURNAL_ENTRIES);
      const total = allDefs.length;
      const allEntries = [...(save.journal ?? [])].reverse().map(e => ({
        ...e,
        category: e.category ?? JOURNAL_ENTRIES[e.id]?.category ?? 'mision',
      }));
      const poiCount = allEntries.filter(e => e.category === 'poi').length;
      const misionCount = allEntries.filter(e => e.category === 'mision').length;
      const filtered = this.journalFilter === 'all' ? allEntries : allEntries.filter(e => e.category === this.journalFilter);

      const foundRelics = (save.relics ?? []).length;
      const doneTrials = (save.trials ?? []).length;
      c.innerHTML = `<img class="anime-banner" src="/src/assets/images/gran_sabana_anime_1795920462159.jpg" alt="La Gran Sabana estilo anime" referrerpolicy="no-referrer" />
        <div class="arcs-summary">
          <div class="arc-stat"><div class="k">Historia</div><div class="v">${Math.min(save.objective, MAIN_MISSION.objectives.length)} / ${MAIN_MISSION.objectives.length}</div></div>
          <div class="arc-stat"><div class="k">Pistas de Arcos</div><div class="v">${foundRelics} / ${STORY_RELICS.length}</div></div>
          <div class="arc-stat"><div class="k">Pruebas de Luz</div><div class="v">${doneTrials} / ${MAWARI_TRIALS.length}</div></div>
          <div class="arc-stat"><div class="k">Logros</div><div class="v">${(save.achievements ?? []).length} / ${ACHIEVEMENTS.length}</div></div>
        </div>
        <div class="journal-header">
          <div>
            <h3>Diario de Viaje de Ka</h3>
            <div class="journal-sub">Notas automáticas al descubrir puntos de interés, pistas de arcos y misiones</div>
          </div>
          <span class="journal-count">${allEntries.length} / ${total} notas registradas</span>
        </div>
        <div class="journal-filters">
          <button type="button" data-jfilter="all" class="${this.journalFilter === 'all' ? 'active' : ''}">Todas (${allEntries.length})</button>
          <button type="button" data-jfilter="poi" class="${this.journalFilter === 'poi' ? 'active' : ''}">🧭 Puntos y pistas (${poiCount})</button>
          <button type="button" data-jfilter="mision" class="${this.journalFilter === 'mision' ? 'active' : ''}">🎯 Misiones y pruebas (${misionCount})</button>
        </div>
        ${filtered.length
          ? `<div class="journal-list">${filtered.map((e, idx) => `<article class="journal-entry">
              <div class="journal-meta">
                <span>📍 ${e.location}</span>
                <span class="journal-meta-right">
                  <span class="journal-badge ${e.category}">${e.category === 'poi' ? '🧭 Punto de interés' : '🎯 Misión'}</span>
                  <span>Nota #${filtered.length - idx}</span>
                </span>
              </div>
              <h4>${e.title}</h4>
              <p>«${e.reflection}»</p>
            </article>`).join('')}</div>`
          : `<p class="note">${allEntries.length ? 'Aún no hay notas en esta categoría. Sigue explorando los tepuyes y completando objetivos.' : 'Comienza la travesía por Canaima: Ka anotará automáticamente cada punto de interés descubierto y cada misión completada.'}</p>`}
        <p class="note">El Diario de Viaje se guarda automáticamente y se transfiere al archivo del Capítulo IV.</p>`;

      c.querySelectorAll<HTMLButtonElement>('[data-jfilter]').forEach(btn => {
        btn.onclick = () => {
          this.journalFilter = btn.dataset.jfilter as 'all' | 'poi' | 'mision';
          this.renderPanelTab(this.lastSave!);
        };
      });
    } else if (this.tab === 'logros') {
      const unlockedIds = new Set((save.achievements ?? []).map(a => a.id));
      c.innerHTML = `<div class="journal-header">
          <h3>Logros de expedición</h3>
          <span class="journal-count">${unlockedIds.size} / ${ACHIEVEMENTS.length} desbloqueados</span>
        </div>
        <div class="grid">${ACHIEVEMENTS.map(a => {
          const ok = unlockedIds.has(a.id);
          const hiddenDesc = a.secret && !ok ? 'Zona secreta por descubrir explorando Canaima y los tepuyes.' : a.desc;
          return `<div class="card ach-card ${ok ? 'unlocked' : 'locked'}">
            <div class="ach-ico">${ok ? a.icon : '🔒'}</div>
            <div>
              <div class="kind">${a.category}${ok ? ' · completado' : ''}</div>
              <h4>${ok || !a.secret ? a.title : 'Zona secreta ???'}</h4>
              <p>${hiddenDesc}</p>
            </div>
          </div>`;
        }).join('')}</div>`;
    } else if (this.tab === 'mochila') {
      const inv = save.inventory;
      const maxWater = save.flags.cantimplora_plus ? 5 : 3;
      const foundRelics = new Set(save.relics ?? []);
      const items: [string, string, string][] = [
        ['Machete', `${inv.machete ?? 0}`, 'Abre trocha en la selva (próximo capítulo: cortar lianas).'],
        ['Linterna frontal', `${inv.linterna ?? 0}`, 'Imprescindible en las cuevas de cuarcita del Chimantá.'],
        ['Mapa de Ernesto', `${inv.mapa ?? 0}`, 'Activa el minimapa (tecla M) y el Pulso de Ernesto (tecla Q / 🧭).'],
        ['Cantimplora', inv.cantimplora ? `${inv.agua ?? 0}/${maxWater} tragos` : 'no encontrada', `Tecla 1 o botón 💧: recupera resistencia. Rellénala en el río o en el Fogón Pemón.`],
      ];
      c.innerHTML = `<div class="grid">${items.map(([n, q, d]) => `<div class="card"><h4>${n}</h4><div class="kind">${q}</div><p>${d}</p></div>`).join('')}</div>
      <div class="section-heading"><span>Reliquias y pistas de los arcos narrativos</span><span class="journal-count">${foundRelics.size} / ${STORY_RELICS.length}</span></div>
      <div class="grid">${STORY_RELICS.map(r => {
        const has = foundRelics.has(r.id);
        return `<div class="card ${has ? '' : 'locked'}">
          <div class="kind">${r.arc}</div>
          <h4>${has ? r.title : 'Pista por descubrir ???'}</h4>
          <p>${has ? `Encontrada en ${r.location}. Revisa el Diario de Viaje para leer las notas de Ka.` : `Usa el Pulso de Ernesto (Q / 🧭) cerca de ${r.location}.`}</p>
        </div>`;
      }).join('')}</div>`;
    } else if (this.tab === 'vestimentas') {
      c.innerHTML = `<div class="grid">${OUTFITS.map(o => {
        const locked = o.unlock === 'gallery4' && save.gallery.length < 4;
        const st = o.stats;
        return `<div class="card ${locked ? 'locked' : ''} ${save.outfit === o.id ? 'selected' : ''}" data-outfit="${o.id}" style="cursor:${locked ? 'default' : 'pointer'}">
          <div class="swatch" style="background:linear-gradient(135deg,#${o.colors.shirt.toString(16).padStart(6, '0')} 0 55%,#${o.colors.pants.toString(16).padStart(6, '0')} 55%)"></div>
          <h4>${o.name}</h4><p>${o.desc}</p>
          <div class="stats">Resistencia ${st.staminaMax} · Recuperación ×${st.regen} · Lluvia ${Math.round(st.rain * 100)}% · Velocidad ×${st.speed}</div></div>`;
      }).join('')}</div>`;
      c.querySelectorAll<HTMLElement>('[data-outfit]').forEach(el => el.addEventListener('click', () => {
        if (el.classList.contains('locked')) return;
        this.onOutfit(el.dataset.outfit!);
        this.renderPanelTab(this.lastSave!);
      }));
    } else if (this.tab === 'mapa') {
      c.innerHTML = `<div style="display:flex;gap:20px;flex-wrap:wrap"><canvas id="bigmap" width="420" height="420" style="border-radius:12px;border:1px solid rgba(243,215,154,.4)"></canvas>
        <div style="flex:1;min-width:240px;font-size:14px;line-height:1.7">
        <b style="color:var(--gold)">Parque Nacional Canaima</b><br>${ATTRACTIONS.map(a => '● ' + a.name).join('<br>')}<br><br>
        <span style="opacity:.75">Os pontos dourados são lugares. Nada disso é obrigatório: ande, nade ou reme até eles.</span></div></div>`;
      const bm = c.querySelector<HTMLCanvasElement>('#bigmap')!;
      const bctx = bm.getContext('2d')!;
      if (this.mapImg) bctx.drawImage(this.mapImg, 0, 0, 420, 420);
      bctx.font = '11px Montserrat, sans-serif';
      bctx.textBaseline = 'middle';
      for (const a of ATTRACTIONS) {
        const u = ((a.x + WORLD_SIZE / 2) / WORLD_SIZE) * 420;
        const v = ((a.z + WORLD_SIZE / 2) / WORLD_SIZE) * 420;
        bctx.fillStyle = '#f3d79a';
        bctx.beginPath();
        bctx.arc(u, v, 4, 0, Math.PI * 2);
        bctx.fill();
        bctx.strokeStyle = '#1a100c';
        bctx.stroke();
        bctx.fillStyle = '#f6e6c4';
        bctx.fillText(a.name, u + 6, v);
      }
    } else {
      c.innerHTML = `<div class="section-heading" style="margin-top:0;padding-top:0;border-top:none"><span>Teclado y Ratón (Web / PC)</span></div>
      <table class="keys">${CONTROLS.map(([k, d]) => `<tr><td>${k}</td><td>${d}</td></tr>`).join('')}</table>
      <div class="section-heading"><span>Botones Táctiles (Móvil / iPhone Safari)</span></div>
      <table class="keys">${TOUCH_HELP.map(([k, d]) => `<tr><td>${k}</td><td>${d}</td></tr>`).join('')}</table>
      <p class="note">En Pausa puedes cambiar en cualquier momento entre controles Automáticos, Táctiles o Teclado.</p>`;
    }
  }
}
