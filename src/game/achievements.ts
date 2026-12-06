import { ACHIEVEMENTS, GALLERY, SECRET_ZONES, type AchievementDef } from '../data/content';
import type { AchievementRecord, SaveData } from './state';
import type { LangCode } from './i18n';

const ACH_STORAGE_KEY = 'sanderverse:achievements:v1';

export interface MilestoneTickContext {
  dt: number;
  isPlaying: boolean;
  speed: number;
  altitude: number;
  stormOrDenseFogActive: boolean;
}

export function getAchievementTitle(ach: AchievementDef, lang: LangCode): string {
  return ach.localizedTitle?.[lang] ?? ach.title;
}

export function getAchievementDesc(ach: AchievementDef, lang: LangCode): string {
  return ach.localizedDesc?.[lang] ?? ach.desc;
}

/**
 * Gestor de logros con detección automática de hitos del jugador,
 * almacenamiento persistente dedicado en localStorage y disparo de banners en el HUD.
 */
export class AchievementSystem {
  private distanceTraveled = 0;
  private stormExposureSec = 0;

  constructor(
    private onUnlock: (ach: AchievementDef) => void,
    private onSecretZone: (zoneName: string) => void,
  ) {}

  /** Carga logros persistidos en localStorage y los fusiona con el archivo de partida actual. */
  syncFromLocalStorage(save: SaveData): void {
    save.achievements ??= [];
    const stored = this.readLocalStore();
    const map = new Map<string, AchievementRecord>();
    for (const r of stored) map.set(r.id, r);
    for (const r of save.achievements) {
      if (!map.has(r.id)) map.set(r.id, r);
    }
    const merged = Array.from(map.values());
    save.achievements = merged;
    this.writeLocalStore(merged);
  }

  private readLocalStore(): AchievementRecord[] {
    try {
      const raw = localStorage.getItem(ACH_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  private writeLocalStore(records: AchievementRecord[]): void {
    try {
      localStorage.setItem(ACH_STORAGE_KEY, JSON.stringify(records));
    } catch {
      /* almacenamiento no disponible */
    }
  }

  clearLocalStore(): void {
    try {
      localStorage.removeItem(ACH_STORAGE_KEY);
    } catch {
      /* ignore */
    }
  }

  unlock(save: SaveData, id: string): boolean {
    save.achievements ??= [];
    if (save.achievements.some(a => a.id === id)) return false;
    const def = ACHIEVEMENTS.find(a => a.id === id);
    if (!def) return false;
    const rec: AchievementRecord = { id: def.id, unlockedAt: new Date().toISOString() };
    save.achievements.push(rec);
    const stored = this.readLocalStore();
    if (!stored.some(r => r.id === id)) {
      stored.push(rec);
      this.writeLocalStore(stored);
    }
    this.onUnlock(def);
    return true;
  }

  /** Detecta automáticamente hitos de colección en la mochila / galería. */
  checkCollectionMilestones(save: SaveData): void {
    const count = save.gallery.length;
    if (count >= 1) this.unlock(save, 'primer_coleccionable');
    const floraFaunaCount = save.gallery.filter(id => {
      const g = GALLERY.find(x => x.id === id);
      return g && (g.kind === 'flora' || g.kind === 'fauna');
    }).length;
    if (floraFaunaCount >= 3) this.unlock(save, 'naturalista_tepuy');
    if (count >= 4) this.unlock(save, 'solo_fotos');
    if (count >= GALLERY.length) this.unlock(save, 'enciclopedia_roraima');
  }

  /** Detecta hitos continuos de exploración (distancia recorrida y clima extremo). */
  checkContinuousMilestones(save: SaveData, ctx: MilestoneTickContext): void {
    if (!ctx.isPlaying) return;
    if (ctx.speed > 0.25) {
      this.distanceTraveled += ctx.speed * ctx.dt;
      if (this.distanceTraveled >= 350) {
        this.unlock(save, 'caminante_sabana');
      }
    }
    if (ctx.stormOrDenseFogActive) {
      this.stormExposureSec += ctx.dt;
      if (this.stormExposureSec >= 4.5) {
        this.unlock(save, 'sobreviviente_tormenta');
      }
    }
  }

  checkSecretZones(save: SaveData, px: number, pz: number): boolean {
    let unlocked = false;
    for (const z of SECRET_ZONES) {
      if (save.seen.includes(z.id)) continue;
      if (Math.hypot(px - z.x, pz - z.z) <= z.radius) {
        save.seen.push(z.id);
        this.onSecretZone(z.name);
        if (this.unlock(save, z.achievementId)) unlocked = true;
      }
    }
    return unlocked;
  }
}
