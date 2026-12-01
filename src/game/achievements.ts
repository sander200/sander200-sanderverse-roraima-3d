import { ACHIEVEMENTS, SECRET_ZONES, type AchievementDef } from '../data/content';
import type { SaveData } from './state';

export class AchievementSystem {
  constructor(
    private onUnlock: (ach: AchievementDef) => void,
    private onSecretZone: (zoneName: string) => void,
  ) {}

  unlock(save: SaveData, id: string): boolean {
    save.achievements ??= [];
    if (save.achievements.some(a => a.id === id)) return false;
    const def = ACHIEVEMENTS.find(a => a.id === id);
    if (!def) return false;
    save.achievements.push({ id: def.id, unlockedAt: new Date().toISOString() });
    this.onUnlock(def);
    return true;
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
