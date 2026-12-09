import { GALLERY, ANIME_ARTWORKS, OUTFITS, MAIN_MISSION, CONTROLS, TOUCH_HELP, JOURNAL_ENTRIES, ACHIEVEMENTS, MYSTERY_CLUES, type AchievementDef, type GalleryItem } from '../data/content';
import { STORY_RELICS, MAWARI_TRIALS } from '../world/expedition';
import type { SaveData } from '../game/state';
import type { ActiveContextHint } from '../game/hints';
import type { TacticalHudState } from '../game/actionMoba';
import { WORLD_SIZE } from '../world/layout';
import { DISCOVERY_POIS, type DiscoveryCategory } from '../world/discovery';
import { i18n } from '../game/i18n';
import { speak as speakVoice } from '../game/voices';
import { getAchievementDesc, getAchievementTitle } from '../game/achievements';
import { GAME_LEVELS, SNAKE_INJURY_INFO, type TimedMissionHud } from '../world/survivalWorld';
import type { AncestralHeartHudState } from '../game/ancestralHeart';
import type { AncestralHeartHudState } from '../game/ancestralHeart';

export type HudSkillKey = 'strike' | 'terrain' | 'dash' | 'kai' | 'blowgun' | 'smoke' | 'hide' | 'fruit' | 'antivenom';

export interface MinimapMarker {
  x: number;
  z: number;
  color: string;
  kind?: 'objective' | 'relic' | 'trial' | DiscoveryCategory;
  pulse?: number;
  clampToEdge?: boolean;
}

const $ = <T extends HTMLElement = HTMLElement>(sel: string) => document.querySelector(sel) as T;

export class HUD {
  private map = $<HTMLCanvasElement>('#minimap');
  private mapImg: HTMLCanvasElement | null = null;
  showMap = true;
  private dlgQueue: { who: string; text: string }[] = [];
  private dlgKey: string = '';
  private dlgLine: number = 0;
  private dlgDone: (() => void) | null = null;
  dialogueOpen = false;
  panelOpen = false;
  private tab = 'galeria';
  private journalFilter: 'all' | 'poi' | 'mision' = 'all';
  private bagFilter: 'all' | 'flora' | 'fauna' | 'gear' | 'relics' = 'all';
  private selectedSpecimenId: string | null = null;
  private achQueue: AchievementDef[] = [];
  private achBusy = false;
  private lastHintKey = '';
  onOutfit: (id: string) => void = () => {};
  onDeletePhoto: (id: string) => void = () => {};
  onDismissHint: () => void = () => {};
  onHintPulse: () => void = () => {};
  onCastSkill: (skill: HudSkillKey) => void = () => {};
  onSolveMystery: (verdict: 'caiman_traidor' | 'barbara_macumba' | 'pacto_sombra') => void = () => {};
  onAncestralPulse: () => void = () => {};
  onAncestralPulse: () => void = () => {};
  onDialogueClose: () => void = () => {};

  constructor() {
    $('#dialogue').addEventListener('click', () => { if (!this.choiceOpen) this.advance(); });
    const dlgClose = document.querySelector<HTMLButtonElement>('#dlg-close-x');
    if (dlgClose) {
      dlgClose.addEventListener('click', ev => {
        ev.stopPropagation();
        this.closeDialogue();
      });
    }
    document.querySelectorAll<HTMLButtonElement>('.tabs button[data-tab]').forEach(b =>
      b.addEventListener('click', () => { this.tab = b.dataset.tab!; if (this.lastSave) this.renderPanelTab(this.lastSave); }));
    document.querySelectorAll<HTMLButtonElement>('.moba-skill[data-skill]').forEach(btn => {
      btn.addEventListener('click', ev => {
        ev.stopPropagation();
        this.onCastSkill(btn.dataset.skill as HudSkillKey);
      });
    });
    const heartBtn = document.querySelector<HTMLButtonElement>('#ancestral-heart-btn');
    if (heartBtn) {
      heartBtn.addEventListener('click', ev => {
        ev.stopPropagation();
        this.onAncestralPulse();
      });
    }
  }

  setMapImage(img: HTMLCanvasElement) { this.mapImg = img; }
  show(v: boolean) { $('#hud').hidden = !v; }

  objectives(save: SaveData) {
    const objs = MAIN_MISSION.objectives;
    const done = save.objective >= objs.length;
    const rel = (save.relics ?? []).length;
    const tri = (save.trials ?? []).length;
    const clues = (save.mysteryClues ?? []).length;
    $('.mission-title').textContent = MAIN_MISSION.title;
    $('.mission-obj').textContent = done ? 'Capítulo completado · Explora libremente' : objs[save.objective].text;
    $('.mission-side').textContent = `📷 ${save.gallery.length}/${GALLERY.length} · 🔍 Misterio ${clues}/${MYSTERY_CLUES.length} · 🧭 Pistas ${rel}/${STORY_RELICS.length} · ⚡ Pruebas ${tri}/${MAWARI_TRIALS.length}`;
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

  vitals(stamina: number, max: number, icons: string[]) {
    const f = $('#stamina-fill');
    f.style.width = `${(stamina / max) * 100}%`;
    f.classList.toggle('low', stamina / max < 0.25);
    $('#status-icons').textContent = icons.join('   ');
  }

  prompt(text: string | null) {
    const p = $('#prompt');
    if (!text) { p.hidden = true; return; }
    p.hidden = false; p.innerHTML = text;
  }

  toast(text: string, ms = 4200) {
    const el = document.createElement('div');
    el.className = 'toast'; el.innerHTML = text;
    $('#toasts').appendChild(el);
    setTimeout(() => el.remove(), ms);
  }

  tacticalHud(st: TacticalHudState) {
    const hpPct = Math.max(0, Math.min(100, (st.hp / st.maxHp) * 100));
    const hpFill = $('#moba-hp-fill');
    if (hpFill) {
      hpFill.style.width = `${hpPct}%`;
      hpFill.classList.toggle('low', hpPct < 30);
    }
    const hpNum = $('#moba-hp-num');
    if (hpNum) hpNum.textContent = `${st.hp}`;
    const hpLbl = document.querySelector<HTMLElement>('#moba-hp-lbl');
    if (hpLbl) hpLbl.textContent = i18n.pick({ 'es-VE': 'VIDA', 'pt-BR': 'VIDA', 'en-US': 'HP' });

    const stateEl = $('#moba-state-txt');
    if (stateEl) {
      if (st.inStealth) {
        stateEl.textContent = i18n.pick({
          'es-VE': '🌿 OCULTO EN EL MATO · Crítico ×2.2',
          'pt-BR': '🌿 OCULTO NO MATO · Crítico ×2.2',
          'en-US': '🌿 HIDDEN IN BRUSH · Critical ×2.2',
        });
        stateEl.className = 'moba-state-txt stealth';
      } else if (st.alertLevel === 'persecucion') {
        stateEl.textContent = i18n.pick({
          'es-VE': '⚔️ PERSECUCIÓN ACTIVA · Ocúltate (C)',
          'pt-BR': '⚔️ PERSEGUIÇÃO ATIVA · Oculte-se (C)',
          'en-US': '⚔️ ACTIVE PURSUIT · Hide in brush (C)',
        });
        stateEl.className = 'moba-state-txt danger';
      } else if (st.alertLevel === 'alerta') {
        stateEl.textContent = i18n.pick({
          'es-VE': '👁️ Enemigos buscando tu rastro',
          'pt-BR': '👁️ Inimigos procurando seu rastro',
          'en-US': '👁️ Enemies searching your trail',
        });
        stateEl.className = 'moba-state-txt alert';
      } else {
        const terrLbl = st.terrain === 'selva'
          ? i18n.pick({ 'es-VE': 'Selva / Pantanal', 'pt-BR': 'Selva / Pantanal', 'en-US': 'Jungle / Marsh' })
          : st.terrain === 'agua'
            ? i18n.pick({ 'es-VE': 'Río / Orilla', 'pt-BR': 'Rio / Margem', 'en-US': 'River / Shore' })
            : i18n.pick({ 'es-VE': 'Roca / Tepuy', 'pt-BR': 'Rocha / Tepui', 'en-US': 'Rock / Tepui' });
        stateEl.textContent = `${terrLbl}${st.barbaraBlessing ? ' · Protección' : ''}`;
        stateEl.className = 'moba-state-txt';
      }
    }

    const vig = $('#stealth-vignette');
    if (vig) {
      vig.classList.toggle('stealth', st.inStealth);
      vig.classList.toggle('hurt', st.hurtFlash);
    }

    const hideBtn = document.querySelector<HTMLButtonElement>('.moba-skill[data-skill="hide"]');
    if (hideBtn) hideBtn.classList.toggle('hide-active', st.inStealth);
    const hideLbl = document.querySelector<HTMLElement>('#sk-lbl-hide');
    if (hideLbl) {
      hideLbl.textContent = st.inStealth
        ? i18n.pick({ 'es-VE': 'Oculto', 'pt-BR': 'Oculto', 'en-US': 'Hidden' })
        : i18n.pick({ 'es-VE': 'Ocultar', 'pt-BR': 'Ocultar', 'en-US': 'Hide' });
    }

    const strikeLbl = $('#sk-lbl-strike');
    if (strikeLbl) {
      strikeLbl.textContent = st.inStealth
        ? i18n.pick({ 'es-VE': 'Emboscada', 'pt-BR': 'Emboscada', 'en-US': 'Ambush' })
        : 'Machete';
    }
    const dashLbl = document.querySelector<HTMLElement>('#sk-lbl-dash');
    if (dashLbl) dashLbl.textContent = i18n.pick({ 'es-VE': 'Esquiva', 'pt-BR': 'Esquiva', 'en-US': 'Dodge' });

    const terrLbl = $('#sk-lbl-terrain');
    if (terrLbl) terrLbl.textContent = st.terrainSkillName;
    const terrIco = $('#sk-ico-terrain');
    if (terrIco) terrIco.textContent = st.terrain === 'selva' ? '🌿' : st.terrain === 'agua' ? '💧' : '🪨';

    const updateCd = (key: 'strike' | 'terrain' | 'dash' | 'kai', val: number) => {
      const cdEl = $(`#sk-cd-${key}`);
      const btn = document.querySelector<HTMLButtonElement>(`.moba-skill[data-skill="${key}"]`);
      if (!cdEl || !btn) return;
      if (val > 0.05) {
        cdEl.hidden = false;
        cdEl.textContent = `${val.toFixed(1)}`;
        btn.classList.add('cooling');
      } else {
        cdEl.hidden = true;
        btn.classList.remove('cooling');
      }
      if (key === 'strike') btn.classList.toggle('stealth-ready', st.inStealth && val <= 0.05);
    };
    updateCd('strike', st.cooldowns.strike);
    updateCd('terrain', st.cooldowns.terrain);
    updateCd('dash', st.cooldowns.dash);
    updateCd('kai', st.cooldowns.kai);

    const bossBar = $('#boss-bar');
    if (bossBar) {
      if (!st.boss) {
        bossBar.hidden = true;
      } else {
        bossBar.hidden = false;
        $('#boss-name').textContent = st.boss.name;
        $('#boss-sub').textContent = st.boss.subtitle;
        $('#boss-hp-txt').textContent = `${Math.ceil(st.boss.hp)} / ${st.boss.maxHp}`;
        $('#boss-fill').style.width = `${Math.max(0, Math.min(100, (st.boss.hp / st.boss.maxHp) * 100))}%`;
      }
    }
  }

  /** Atualiza 3 vidas, nível atual, habilidade RPG Pemón, fome, 3 lesões de cobras, munição e cronômetro. */
  survivalHud(save: SaveData, timed: TimedMissionHud | null) {
    const hunger = Math.max(0, Math.min(100, Math.round(save.hunger ?? 100)));
    const hFill = document.querySelector<HTMLElement>('#hunger-fill');
    if (hFill) {
      hFill.style.width = `${hunger}%`;
      hFill.classList.toggle('low', hunger <= 25);
    }
    const hPct = document.querySelector<HTMLElement>('#hunger-pct');
    if (hPct) hPct.textContent = `${hunger}%`;

    const lives = Math.max(0, Math.min(3, save.lives ?? 3));
    const livesEl = document.querySelector<HTMLElement>('#lives-badge');
    if (livesEl) livesEl.textContent = '❤️'.repeat(lives) + '🖤'.repeat(3 - lives);

    const lvlDef = GAME_LEVELS[Math.max(0, Math.min(GAME_LEVELS.length - 1, (save.level ?? 1) - 1))];
    const lvlEl = document.querySelector<HTMLElement>('#level-badge');
    if (lvlEl) lvlEl.textContent = i18n.pick(lvlDef.name);

    const rpgEl = document.querySelector<HTMLElement>('#rpg-badge');
    if (rpgEl) {
      rpgEl.textContent = i18n.pick({
        'es-VE': `Pemón Nv.${save.rpgSkillLevel ?? 1}`,
        'pt-BR': `Pemón Nv.${save.rpgSkillLevel ?? 1}`,
        'en-US': `Pemón Lv.${save.rpgSkillLevel ?? 1}`,
      });
    }

    const injEl = document.querySelector<HTMLElement>('#injury-badges');
    const injuries = save.injuries ?? [];
    if (injEl) {
      injEl.innerHTML = injuries
        .map(id => {
          const info = SNAKE_INJURY_INFO[id];
          return `<span class="injury-tag" title="${i18n.pick(info.effect)}">${info.icon} ${i18n.pick(info.name)}</span>`;
        })
        .join('');
    }
    const vig = document.querySelector<HTMLElement>('#stealth-vignette');
    if (vig) vig.classList.toggle('poisoned', injuries.includes('cuaima') || injuries.length >= 2);

    const inv = save.inventory;
    const totalFruits = (inv.banana ?? 0) + (inv.manga ?? 0) + (inv.abacate ?? 0);
    const blowLbl = document.querySelector<HTMLElement>('#sk-lbl-blowgun');
    if (blowLbl) blowLbl.textContent = `${i18n.pick({ 'es-VE': 'Dardo', 'pt-BR': 'Dardo', 'en-US': 'Dart' })} (${inv.dardos ?? 0})`;
    const smokeLbl = document.querySelector<HTMLElement>('#sk-lbl-smoke');
    if (smokeLbl) smokeLbl.textContent = `${i18n.pick({ 'es-VE': 'Humo', 'pt-BR': 'Fumaça', 'en-US': 'Smoke' })} (${inv.humo ?? 0})`;
    const fruitLbl = document.querySelector<HTMLElement>('#sk-lbl-fruit');
    if (fruitLbl) fruitLbl.textContent = `${i18n.pick({ 'es-VE': 'Fruta', 'pt-BR': 'Fruta', 'en-US': 'Fruit' })} (${totalFruits})`;
    const antiLbl = document.querySelector<HTMLElement>('#sk-lbl-antivenom');
    if (antiLbl) antiLbl.textContent = `${i18n.pick({ 'es-VE': 'Cura', 'pt-BR': 'Cura', 'en-US': 'Cure' })} (${inv.antiveneno ?? 0})`;

    const tHud = document.querySelector<HTMLElement>('#timed-mission-hud');
    if (tHud) {
      if (!timed) {
        tHud.hidden = true;
      } else {
        tHud.hidden = false;
        tHud.classList.toggle('urgent', timed.urgent);
        const mins = Math.floor(timed.remaining / 60);
        const secs = Math.floor(timed.remaining % 60).toString().padStart(2, '0');
        tHud.textContent = `${timed.label} · ⏱ ${mins}:${secs}`;
      }
    }
  }

  ancestralHeartHud(st: AncestralHeartHudState) {
    const btn = document.querySelector<HTMLButtonElement>('#ancestral-heart-btn');
    if (!btn) return;
    btn.classList.toggle('on-summit', st.onSummit);
    btn.classList.toggle('awakened', st.awakened);
    btn.classList.toggle('cooling', st.cooldown > 0.05);
    const fill = document.querySelector<HTMLElement>('#ah-fill');
    if (fill) fill.style.width = `${st.resonance}%`;
    const pct = document.querySelector<HTMLElement>('#ah-pct');
    if (pct) pct.textContent = st.cooldown > 0.05 ? `${st.cooldown.toFixed(0)}s` : `${st.resonance}%`;
    const lbl = document.querySelector<HTMLElement>('#ah-label');
    if (lbl) {
      lbl.textContent = st.awakened
        ? i18n.pick({ 'es-VE': 'Corazón Despierto', 'pt-BR': 'Coração Desperto', 'en-US': 'Awakened Heart' })
        : st.onSummit
          ? i18n.pick({ 'es-VE': 'Latido · Roraima', 'pt-BR': 'Batimento · Roraima', 'en-US': 'Pulse · Roraima' })
          : i18n.pick({ 'es-VE': 'Corazón Ancestral', 'pt-BR': 'Coração Ancestral', 'en-US': 'Ancestral Heart' });
    }
  }

  ancestralHeartHud(st: AncestralHeartHudState) {
    const btn = document.querySelector<HTMLButtonElement>('#ancestral-heart-btn');
    if (!btn) return;
    btn.classList.toggle('on-summit', st.onSummit);
    btn.classList.toggle('awakened', st.awakened);
    btn.classList.toggle('cooling', st.cooldown > 0.05);
    const fill = document.querySelector<HTMLElement>('#ah-fill');
    if (fill) fill.style.width = `${st.resonance}%`;
    const pct = document.querySelector<HTMLElement>('#ah-pct');
    if (pct) pct.textContent = st.cooldown > 0.05 ? `${st.cooldown.toFixed(0)}s` : `${st.resonance}%`;
    const lbl = document.querySelector<HTMLElement>('#ah-label');
    if (lbl) {
      lbl.textContent = st.awakened
        ? i18n.pick({ 'es-VE': 'Corazón Despierto', 'pt-BR': 'Coração Desperto', 'en-US': 'Awakened Heart' })
        : st.onSummit
          ? i18n.pick({ 'es-VE': 'Latido · Roraima', 'pt-BR': 'Batimento · Roraima', 'en-US': 'Pulse · Roraima' })
          : i18n.pick({ 'es-VE': 'Corazón Ancestral', 'pt-BR': 'Coração Ancestral', 'en-US': 'Ancestral Heart' });
    }
  }

  kaComment(text: string, ms = 5400) {
    const host = $('#ka-comments');
    while (host.children.length >= 2) host.firstElementChild?.remove();
    const el = document.createElement('div');
    el.className = 'ka-comment';
    el.innerHTML = `<div class="ka-who">💬 Sander</div><div class="ka-text">«${text}»</div>`;
    host.appendChild(el);
    setTimeout(() => el.remove(), ms);
  }

  location(name: string) {
    const l = $('#location');
    l.textContent = name; l.classList.add('show');
    setTimeout(() => l.classList.remove('show'), 3200);
  }

  achievement(ach: AchievementDef) {
    this.achQueue.push(ach);
    if (!this.achBusy) this.flushAchievementBanner();
  }

  private flushAchievementBanner() {
    const ach = this.achQueue.shift();
    if (!ach) {
      this.achBusy = false;
      return;
    }
    this.achBusy = true;
    const host = $('#achievement-banners');
    const lang = i18n.textLang;
    const title = getAchievementTitle(ach, lang);
    const desc = getAchievementDesc(ach, lang);
    const el = document.createElement('div');
    el.className = 'ach-banner';
    el.innerHTML = `<div class="ach-ico">${ach.icon}</div>
      <div>
        <div class="ach-kicker">${i18n.t.achUnlockedKicker} · ${ach.category}</div>
        <div class="ach-title">${title}</div>
        <div class="ach-desc">${desc}</div>
      </div>`;
    host.appendChild(el);
    const audioTitle = getAchievementTitle(ach, i18n.audioLang);
    i18n.speak(`${i18n.audioStrings.achToastPrefix} ${audioTitle}`);
    setTimeout(() => {
      el.classList.add('out');
      setTimeout(() => {
        el.remove();
        this.flushAchievementBanner();
      }, 320);
    }, 4600);
  }

  private drawMapIcon(
    ctx: CanvasRenderingContext2D,
    mx: number,
    my: number,
    color: string,
    kind: MinimapMarker['kind'],
    pulse = 0,
    nowSec = 0,
  ) {
    ctx.save();
    ctx.translate(mx, my);

    // Anel de pulso animado quando recém-descoberto ou muito próximo
    if (pulse > 0.01) {
      const wave = (nowSec * 1.45) % 1;
      const ringR = 5.5 + wave * (10 + pulse * 6);
      ctx.save();
      ctx.globalAlpha = Math.max(0, (1 - wave) * (0.45 + pulse * 0.45));
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, ringR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = color;
    ctx.strokeStyle = 'rgba(10, 12, 16, 0.92)';
    ctx.lineWidth = 1.5;

    if (kind === 'flora') {
      // Flor / folha de 4 pétalas para flora rara
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + Math.PI / 4;
        ctx.ellipse(Math.cos(a) * 3.1, Math.sin(a) * 3.1, 2.7, 1.55, a, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff9c4';
      ctx.beginPath();
      ctx.arc(0, 0, 1.7, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'rocha') {
      // Pico rochoso escalonado para formações rochosas icônicas
      ctx.beginPath();
      ctx.moveTo(0, -6.2);
      ctx.lineTo(5.8, 4.4);
      ctx.lineTo(-5.8, 4.4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,244,225,0.65)';
      ctx.beginPath();
      ctx.moveTo(0, -4.4);
      ctx.lineTo(1.8, -0.8);
      ctx.lineTo(-1.8, -0.8);
      ctx.closePath();
      ctx.fill();
    } else if (kind === 'cachoeira') {
      // Gota d'água para cachoeira / poza
      ctx.beginPath();
      ctx.moveTo(0, -6.2);
      ctx.bezierCurveTo(4.6, -1.2, 5.2, 4.8, 0, 5.4);
      ctx.bezierCurveTo(-5.2, 4.8, -4.6, -1.2, 0, -6.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (kind === 'cristal') {
      // Losango facetado para campo de cristais
      ctx.beginPath();
      ctx.moveTo(0, -6.5);
      ctx.lineTo(4.6, 0);
      ctx.lineTo(0, 6.5);
      ctx.lineTo(-4.6, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (kind === 'objective') {
      ctx.beginPath();
      ctx.arc(0, 0, 5.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 245, 200, 0.75)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, 8.0, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  minimap(px: number, pz: number, yaw: number, marks: MinimapMarker[], nowSec = performance.now() * 0.001) {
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
      const maxR = S / 2 - 9;
      if (r > maxR) {
        if (m.clampToEdge === false) continue;
        mx = S / 2 + (dx / r) * maxR;
        my = S / 2 + (dy / r) * maxR;
      }
      this.drawMapIcon(ctx, mx, my, m.color, m.kind, m.pulse ?? 0, nowSec);
    }
    ctx.translate(S / 2, S / 2); ctx.rotate(-yaw + Math.PI);
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(6, 7); ctx.lineTo(0, 3); ctx.lineTo(-6, 7); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  dialogue(lines: { who: string; text: string }[], done?: () => void, key?: string) {
    this.dlgQueue = [...lines];
    this.dlgKey = key ?? '';
    this.dlgLine = 0;
    this.dlgDone = done ?? null;
    this.dialogueOpen = true;
    $('#dialogue').hidden = false;
    this.advance();
  }
  choiceOpen = false;
  private choiceCb: ((i: number) => void) | null = null;
  private setDialoguePortrait(who: string) {
    const img = document.querySelector<HTMLImageElement>('#dialogue .dlg-portrait');
    if (!img) return;
    const w = who.toLowerCase();
    let src = '';
    if (w.includes('bárbara') || w.includes('barbara')) src = './portraits/dona_barbara.png';
    else if (w.includes('sander')) src = './portraits/sander.png';
    else if (w.includes('nayara')) src = './portraits/nayara.png';
    else if (w.includes('ramón') || w.includes('abuelo')) src = './portraits/ramon.png';
    else if (w.includes('montiel')) src = './portraits/montiel.png';
    else if (w.includes('ernesto')) src = './portraits/ernesto.png';
    if (src) {
      img.src = src;
      img.alt = who;
      img.hidden = false;
    } else {
      img.hidden = true;
      img.removeAttribute('src');
    }
  }
  /** decisión: varias opciones; el resultado cambia la historia */
  choice(who: string, prompt: string, options: string[], cb: (i: number) => void) {
    this.choiceOpen = true; this.dialogueOpen = true; this.choiceCb = cb;
    const dlg = $('#dialogue'); dlg.hidden = false; dlg.classList.add('choosing');
    this.setDialoguePortrait(who);
    $('#dialogue .who').textContent = who;
    $('#dialogue .text').textContent = prompt;
    const body = dlg.querySelector('.dlg-body') ?? dlg;
    let box = body.querySelector('.choices') as HTMLElement | null;
    if (!box) { box = document.createElement('div'); box.className = 'choices'; body.insertBefore(box, body.querySelector('.hint')); }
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
    const dlg = $('#dialogue'); dlg.classList.remove('choosing'); dlg.hidden = true;
    const box = dlg.querySelector('.choices'); if (box) box.innerHTML = '';
    cb?.(i);
  }
  closeDialogue() {
    this.dlgQueue = [];
    const wasChoice = this.choiceOpen;
    this.choiceOpen = false;
    this.choiceCb = null;
    this.dialogueOpen = false;
    const dlg = $('#dialogue');
    dlg.classList.remove('choosing');
    dlg.hidden = true;
    const box = dlg.querySelector('.choices');
    if (box) box.innerHTML = '';
    const d = this.dlgDone;
    this.dlgDone = null;
    if (!wasChoice && d) d();
    this.onDialogueClose();
  }
  advance() {
    const next = this.dlgQueue.shift();
    if (!next) {
      $('#dialogue').hidden = true; this.dialogueOpen = false;
      const d = this.dlgDone; this.dlgDone = null; d?.();
      this.onDialogueClose();
      return;
    }
    this.setDialoguePortrait(next.who);
    $('#dialogue .who').textContent = next.who;
    $('#dialogue .text').textContent = next.text;
    // Play voice: try recorded dlg.<key>.<line> then TTS fallback
    const voiceId = this.dlgKey ? `dlg.${this.dlgKey}.${this.dlgLine}` : '';
    this.dlgLine++;
    if (voiceId) speakVoice(voiceId, next.text);
    else speakVoice('', next.text); // pure TTS if no key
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
            <h3>Diario de Viaje de Sander</h3>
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
          : `<p class="note">${allEntries.length ? 'Aún no hay notas en esta categoría. Sigue explorando los tepuyes y completando objetivos.' : 'Comienza la travesía por Canaima: Sander anotará automáticamente cada punto de interés descubierto y cada misión completada.'}</p>`}
        <p class="note">El Diario de Viaje se guarda automáticamente y se transfiere al archivo del Capítulo IV.</p>`;

      c.querySelectorAll<HTMLButtonElement>('[data-jfilter]').forEach(btn => {
        btn.onclick = () => {
          this.journalFilter = btn.dataset.jfilter as 'all' | 'poi' | 'mision';
          this.renderPanelTab(this.lastSave!);
        };
      });
    } else if (this.tab === 'misterio') {
      const found = new Set(save.mysteryClues ?? []);
      const cleared = new Set(save.ambushesCleared ?? []);
      const barbaraVision = found.has('clue_vision_barbara');
      const barbaraState = barbaraVision
        ? 'Visión del Caldero revelada · Clave del misterio'
        : save.flags.barbara === 'aliada'
          ? 'Aliada en el Pantanal · Llévale 2 evidencias para su visión'
          : save.flags.barbara === 'vencida' || save.flags.barbara === 'rival'
            ? 'Amarre roto · Aún puede leer tus evidencias en el caldero'
            : 'Guardiana clave en el Pantanal Occidental';
      const caimanState = cleared.has('caiman_isla')
        ? 'Derrotado en Isla Ratón · Huyó al helicóptero'
        : cleared.has('caiman_playa')
          ? 'Emboscada de playa superada · Acecha en el río e Isla Ratón'
          : 'Activo en Canaima · Prepara atentados en la ruta';
      const canSolve = (found.size >= 3 || barbaraVision) && !save.mysteryVerdict;
      const verdictLabels: Record<string, string> = {
        caiman_traidor: 'Caimán y el infiltrado del campamento (montaje desenmascarado junto a Doña Bárbara)',
        barbara_macumba: 'Doña Bárbara y sus jugos de mando en el pantanal',
        pacto_sombra: 'Conspiración compartida entre Caimán y los secretos del pantanal',
      };

      c.innerHTML = `<div class="journal-header">
          <div>
            <h3>Expediente: Las Muertes del Carrao y el Secreto de Roraima</h3>
            <div class="journal-sub">Reúne evidencias en el Pantanal, el Campamento de Caimán e Isla Ratón y consulta a Doña Bárbara para descifrar la verdad</div>
          </div>
          <span class="journal-count">${found.size} / ${MYSTERY_CLUES.length} evidencias</span>
        </div>
        <div class="barbara-dossier">
          <img src="./portraits/dona_barbara.png" alt="Doña Bárbara" />
          <div>
            <h4>Doña Bárbara · Clave del Misterio y Guardiana del Pantanal</h4>
            <p>Solo ella conoce el verdadero sello de sus brebajes y percibe la energía ancestral del Monte Roraima. Tráele al menos 2 evidencias para que lea el humo del caldero y revele la conexión oculta. Estado actual: <b>${barbaraState}</b>.</p>
          </div>
        </div>
        <div class="arcs-summary">
          <div class="arc-stat"><div class="k">Doña Bárbara</div><div class="v" style="font-size:12.5px">${barbaraState}</div></div>
          <div class="arc-stat"><div class="k">Caimán</div><div class="v" style="font-size:12.5px">${caimanState}</div></div>
          <div class="arc-stat"><div class="k">Atentados Superados</div><div class="v">${cleared.size} / 3</div></div>
          <div class="arc-stat"><div class="k">Caso</div><div class="v" style="font-size:12.5px">${save.mysteryVerdict ? 'Resuelto' : canSolve ? 'Listo para veredicto' : `${found.size}/3 evidencias`}</div></div>
        </div>
        <div class="grid">${MYSTERY_CLUES.map((cl, i) => {
          const ok = found.has(cl.id);
          return `<div class="card ${ok ? '' : 'locked'}">
            <div class="kind">Evidencia #${i + 1} · ${ok ? cl.suspect : 'Sin examinar'}</div>
            <h4>${ok ? cl.title : '??? (Rastrea con Pulso Q o habla con Doña Bárbara)'}</h4>
            <p>${ok ? cl.summary : `Ubicación aproximada: ${cl.location}`}</p>
          </div>`;
        }).join('')}</div>
        ${save.mysteryVerdict
          ? `<div class="mystery-verdict-box"><h4>Veredicto registrado para el Capítulo IV</h4><p>${verdictLabels[save.mysteryVerdict] ?? save.mysteryVerdict}</p></div>`
          : canSolve
            ? `<div class="mystery-verdict-box">
                <h4>Tienes las pruebas para resolver el misterio del Carrao</h4>
                <p>Elige tu conclusión definitiva ante Inparques, la comunidad pemón y Doña Bárbara:</p>
                <div class="mystery-verdict-btns">
                  <button type="button" class="primary" data-verdict="caiman_traidor">Acusar a Caimán (verdad revelada por Doña Bárbara)</button>
                  <button type="button" data-verdict="barbara_macumba">Acusar a Doña Bárbara por macumba</button>
                  <button type="button" data-verdict="pacto_sombra">Exponer una conspiración de ambos</button>
                </div>
              </div>`
            : `<p class="note">Explora el Pantanal Occidental de Doña Bárbara, el Campamento de Caimán e Isla Ratón (usa <b>Q</b>) y lleva 2 pistas a <b>Doña Bárbara</b> para activar su Visión del Caldero.</p>`}`;

      c.querySelectorAll<HTMLButtonElement>('[data-verdict]').forEach(btn => {
        btn.onclick = () => {
          const v = btn.dataset.verdict as 'caiman_traidor' | 'barbara_macumba' | 'pacto_sombra';
          this.closePanel();
          this.onSolveMystery(v);
        };
      });
    } else if (this.tab === 'logros') {
      const lang = i18n.textLang;
      const unlockedMap = new Map((save.achievements ?? []).map(a => [a.id, a.unlockedAt]));
      c.innerHTML = `<div class="journal-header">
          <div>
            <h3>${i18n.t.achSectionTitle}</h3>
            <div class="journal-sub">${i18n.t.achStoredLocally}</div>
          </div>
          <span class="journal-count">${unlockedMap.size} / ${ACHIEVEMENTS.length} ${i18n.t.achUnlockedCount}</span>
        </div>
        <div class="grid">${ACHIEVEMENTS.map(a => {
          const unlockedAt = unlockedMap.get(a.id);
          const ok = !!unlockedAt;
          const title = ok || !a.secret ? getAchievementTitle(a, lang) : '???';
          const hiddenDesc = a.secret && !ok ? i18n.t.achSecretHint : getAchievementDesc(a, lang);
          const dateMeta = unlockedAt ? ` · ${new Date(unlockedAt).toLocaleDateString()}` : '';
          return `<div class="card ach-card ${ok ? 'unlocked' : 'locked'}">
            <div class="ach-ico">${ok ? a.icon : '🔒'}</div>
            <div>
              <div class="kind">${a.category}${ok ? ` · ${i18n.t.achCompleted}${dateMeta}` : ''}</div>
              <h4>${title}</h4>
              <p>${hiddenDesc}</p>
            </div>
          </div>`;
        }).join('')}</div>`;
    } else if (this.tab === 'mochila') {
      const lang = i18n.textLang;
      const t = i18n.t;
      const inv = save.inventory;
      const maxWater = save.flags.cantimplora_plus ? 5 : 3;
      const foundRelics = new Set(save.relics ?? []);
      const foundGallery = new Set(save.gallery ?? []);

      const specimenName = (g: GalleryItem) => g.localizedName?.[lang] ?? g.name;
      const specimenHabitat = (g: GalleryItem) => g.habitat?.[lang] ?? g.dato;
      const specimenEcology = (g: GalleryItem) => g.ecology?.[lang] ?? g.desc;
      const specimenPemon = (g: GalleryItem) => g.pemonNote?.[lang] ?? g.dato;

      const selectedItem = this.selectedSpecimenId
        ? GALLERY.find(g => g.id === this.selectedSpecimenId && foundGallery.has(g.id)) ?? null
        : null;

      const specimens = GALLERY.filter(g => {
        if (this.bagFilter === 'flora') return g.kind === 'flora';
        if (this.bagFilter === 'fauna') return g.kind === 'fauna';
        if (this.bagFilter === 'gear' || this.bagFilter === 'relics') return false;
        return true;
      });

      const items: [string, string, string][] = [
        ['Machete (F)', `${inv.machete ?? 1}`, i18n.pick({ 'es-VE': 'Combate cuerpo a cuerpo, emboscadas desde el mato y defensa contra cobras.', 'pt-BR': 'Combate corpo a corpo, emboscadas no mato e defesa contra cobras.', 'en-US': 'Melee combat, brush ambushes, and snake defense.' })],
        ['Cerbatana / Curare (G)', `${inv.dardos ?? 0}`, i18n.pick({ 'es-VE': 'Disparo silencioso que aturde garimpeiros o elimina cobras sin romper sigilo.', 'pt-BR': 'Disparo silencioso que atordoa garimpeiros ou elimina cobras sem quebrar sigilo.', 'en-US': 'Silent curare dart that stuns garimpeiros or eliminates snakes without breaking stealth.' })],
        ['Bomba de Humo (H)', `${inv.humo ?? 0}`, i18n.pick({ 'es-VE': 'Nube de resina Pemón que oculta a Sander 5s ante disparos y persecución.', 'pt-BR': 'Nuvem de resina Pemón que oculta Sander por 5s diante de tiros e perseguição.', 'en-US': 'Pemón resin smoke cloak hiding Sander for 5s from gunfire and pursuit.' })],
        ['Frutas (2)', `🍌${inv.banana ?? 0} · 🥭${inv.manga ?? 0} · 🥑${inv.abacate ?? 0}`, i18n.pick({ 'es-VE': 'Bananas, mangas y aguacates reponen hambre, energía y vida.', 'pt-BR': 'Bananas, mangas e abacates repõem fome, energia e vida.', 'en-US': 'Bananas, mangoes, and avocados restore hunger, stamina, and HP.' })],
        ['Antiveneno Pemón (3)', `${inv.antiveneno ?? 0}`, i18n.pick({ 'es-VE': 'Cura las 3 lesiones de cobras (Mapanare, Cascabel y Cuaima Piña).', 'pt-BR': 'Cura as 3 lesões de cobras (Mapanare, Cascavel e Cuaima Piña).', 'en-US': 'Cures all 3 snakebite injuries (Mapanare, Rattlesnake, Bushmaster).' })],
        ['Cantimplora (1)', inv.cantimplora ? `${inv.agua ?? 0}/${maxWater}` : '0', i18n.pick({ 'es-VE': 'Tecla 1 / 💧: recupera resistencia y vida en la travesía.', 'pt-BR': 'Tecla 1 / 💧: recupera vigor e vida na travessia.', 'en-US': 'Key 1 / 💧: restores stamina and HP during the trek.' })],
      ];

      const detailHtml = selectedItem
        ? `<section class="bag-inspector" id="bag-inspector">
            <img src="${selectedItem.image}" alt="${specimenName(selectedItem)}" referrerpolicy="no-referrer" />
            <div class="bag-inspector-body">
              <div class="bag-inspector-head">
                <div>
                  <div class="kind">${selectedItem.kind} · ${selectedItem.scientificName ?? ''}</div>
                  <h3>${specimenName(selectedItem)}</h3>
                </div>
                <div class="bag-inspector-actions">
                  <button type="button" id="bag-listen-btn" class="primary">${t.bagListenBtn}</button>
                  <button type="button" id="bag-close-detail">${t.bagCloseDetail}</button>
                </div>
              </div>
              <div class="bag-facts">
                <div><b>${t.bagHabitat}:</b> ${specimenHabitat(selectedItem)}</div>
                ${selectedItem.altitude ? `<div><b>${t.bagAltitude}:</b> ${selectedItem.altitude}</div>` : ''}
              </div>
              <p class="bag-ecology"><b>${t.bagEcology}:</b> ${specimenEcology(selectedItem)}</p>
              <p class="bag-pemon"><b>${t.bagPemonNote}:</b> ${specimenPemon(selectedItem)}</p>
            </div>
          </section>`
        : '';

      const showSpecimens = this.bagFilter === 'all' || this.bagFilter === 'flora' || this.bagFilter === 'fauna';
      const showGear = this.bagFilter === 'all' || this.bagFilter === 'gear';
      const showRelics = this.bagFilter === 'all' || this.bagFilter === 'relics';

      c.innerHTML = `<div class="journal-header">
          <div>
            <h3>${t.bagTitle}</h3>
            <div class="journal-sub">${t.bagSubtitle}</div>
          </div>
          <span class="journal-count">${foundGallery.size} / ${GALLERY.length}</span>
        </div>
        <div class="journal-filters">
          <button type="button" data-bfilter="all" class="${this.bagFilter === 'all' ? 'active' : ''}">${t.bagFilterAll}</button>
          <button type="button" data-bfilter="flora" class="${this.bagFilter === 'flora' ? 'active' : ''}">${t.bagFilterFlora}</button>
          <button type="button" data-bfilter="fauna" class="${this.bagFilter === 'fauna' ? 'active' : ''}">${t.bagFilterFauna}</button>
          <button type="button" data-bfilter="gear" class="${this.bagFilter === 'gear' ? 'active' : ''}">${t.bagFilterGear}</button>
          <button type="button" data-bfilter="relics" class="${this.bagFilter === 'relics' ? 'active' : ''}">${t.bagFilterRelics}</button>
        </div>
        ${detailHtml}
        ${showSpecimens ? `<div class="section-heading" style="margin-top:8px"><span>${t.bagSpecimensHeading}</span><span class="journal-count">${t.bagInspectHint}</span></div>
        <div class="grid">${specimens.map(g => {
          const has = foundGallery.has(g.id);
          const active = this.selectedSpecimenId === g.id;
          return `<div class="card bag-item ${has ? 'discovered' : 'locked'} ${active ? 'selected' : ''}" data-specimen="${g.id}">
            <img class="gallery-art" src="${g.image}" alt="${has ? specimenName(g) : '???'}" referrerpolicy="no-referrer" />
            <div class="kind">${g.kind}${has && g.scientificName ? ` · <i>${g.scientificName}</i>` : ''}</div>
            <h4>${has ? specimenName(g) : '???'}</h4>
            <p>${has ? specimenEcology(g) : t.bagUndiscovered}</p>
            ${has && g.altitude ? `<div class="stats">${g.altitude}</div>` : ''}
          </div>`;
        }).join('')}</div>` : ''}
        ${showGear ? `<div class="section-heading"><span>${t.bagGearHeading}</span></div>
        <div class="grid">${items.map(([n, q, d]) => `<div class="card"><h4>${n}</h4><div class="kind">${q}</div><p>${d}</p></div>`).join('')}</div>` : ''}
        ${showRelics ? `<div class="section-heading"><span>${t.bagRelicsHeading}</span><span class="journal-count">${foundRelics.size} / ${STORY_RELICS.length}</span></div>
        <div class="grid">${STORY_RELICS.map(r => {
          const has = foundRelics.has(r.id);
          return `<div class="card ${has ? '' : 'locked'}">
            <div class="kind">${r.arc}</div>
            <h4>${has ? r.title : '???'}</h4>
            <p>${has ? `${r.location}` : `Q / 🧭 · ${r.location}`}</p>
          </div>`;
        }).join('')}</div>` : ''}`;

      c.querySelectorAll<HTMLButtonElement>('[data-bfilter]').forEach(btn => {
        btn.onclick = () => {
          this.bagFilter = btn.dataset.bfilter as 'all' | 'flora' | 'fauna' | 'gear' | 'relics';
          this.renderPanelTab(this.lastSave!);
        };
      });
      c.querySelectorAll<HTMLElement>('[data-specimen]').forEach(card => {
        card.onclick = () => {
          const id = card.dataset.specimen!;
          if (!foundGallery.has(id)) return;
          this.selectedSpecimenId = this.selectedSpecimenId === id ? null : id;
          this.renderPanelTab(this.lastSave!);
        };
      });
      c.querySelector<HTMLButtonElement>('#bag-close-detail')?.addEventListener('click', () => {
        this.selectedSpecimenId = null;
        this.renderPanelTab(this.lastSave!);
      });
      c.querySelector<HTMLButtonElement>('#bag-listen-btn')?.addEventListener('click', () => {
        if (!selectedItem) return;
        const aLang = i18n.audioLang;
        const spokenName = selectedItem.localizedName?.[aLang] ?? selectedItem.name;
        const spokenEco = selectedItem.ecology?.[aLang] ?? selectedItem.desc;
        const spokenNote = selectedItem.pemonNote?.[aLang] ?? selectedItem.dato;
        i18n.speak(`${spokenName}. ${spokenEco} ${spokenNote}`, true);
      });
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
      const discovered = new Set(save.discoveredPois ?? []);
      const discoveredList = DISCOVERY_POIS.filter(p => discovered.has(p.id));
      c.innerHTML = `<div style="display:flex;gap:20px;flex-wrap:wrap"><canvas id="bigmap" width="420" height="420" style="border-radius:12px;border:1px solid rgba(243,215,154,.4)"></canvas>
        <div style="flex:1;min-width:240px;font-size:14px;line-height:1.7">
        <b style="color:var(--gold)">Sector Occidental — Canaima & Monte Roraima</b><br>● Laguna de Canaima (inicio y Carrera de la Sabana)<br>● Aldea Pemón (pista de Krim y Lucha)<br>● Río Carrao → Río Churún<br>● Isla Ratón (pista minera y embarcadero)<br>● Mirador Laime (Fogón Pemón y Senda del Estruendo)<br>● Auyantepuy, La Rampa y Ruinas del Wazacá<br><br>
        <b style="color:#8ff2a2">Pontos de Interesse Descobertos (${discoveredList.length}/${DISCOVERY_POIS.length})</b><br>
        <span style="font-size:12.5px;opacity:.88">🌿 Flora rara · 🪨 Formação rochosa · 💧 Queda d'água · 💎 Cristais</span><br>
        ${discoveredList.length
          ? `<div style="margin-top:6px;max-height:140px;overflow:auto;font-size:13px">${discoveredList.map(p => `<div style="color:${p.color}">• ${p.name}</div>`).join('')}</div>`
          : `<div style="margin-top:6px;opacity:.7;font-size:13px">Aproxime-se de floras raras e formações rochosas icônicas para revelá-las no minimapa.</div>`}
        <br><span style="opacity:.75">Consejo: usa <b>Q</b> (PC) o <b>🧭</b> (móvil/iPhone) para lanzar el Pulso de Ernesto.</span></div></div>`;
      const bm = c.querySelector<HTMLCanvasElement>('#bigmap')!;
      const bctx = bm.getContext('2d')!;
      if (this.mapImg) bctx.drawImage(this.mapImg, 0, 0, 420, 420);
      for (const poi of discoveredList) {
        const mx = ((poi.x + WORLD_SIZE / 2) / WORLD_SIZE) * 420;
        const my = ((poi.z + WORLD_SIZE / 2) / WORLD_SIZE) * 420;
        this.drawMapIcon(bctx, mx, my, poi.color, poi.category, 0, 0);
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
