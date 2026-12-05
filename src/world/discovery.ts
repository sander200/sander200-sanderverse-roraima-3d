import { RAMP } from './terrain';
import { SUMMIT } from './summit';
import { POZA, MIRADOR } from './layout';

export type DiscoveryCategory = 'flora' | 'rocha' | 'cachoeira' | 'cristal';

export interface DiscoveryPOI {
  id: string;
  name: string;
  category: DiscoveryCategory;
  x: number;
  z: number;
  /** Raio de proximidade (em metros) para o jogador "descobrir" o ponto no minimapa */
  discoverRadius: number;
  /** Raio máximo em que o marcador permanece em destaque suave no minimapa */
  color: string;
}

export interface MinimapDiscoveryMark {
  id: string;
  x: number;
  z: number;
  color: string;
  kind: DiscoveryCategory;
  label: string;
  /** 0..1 pulso visual animado logo após a descoberta ou ao estar muito próximo */
  pulse: number;
  /** true enquanto o jogador está dentro do alcance de destaque imediato */
  nearby: boolean;
}

export const DISCOVERY_POIS: DiscoveryPOI[] = [
  // Floras raras da Gran Sabana e do cume do Monte Roraima / Auyantepuy
  {
    id: 'flora_dormideras',
    name: 'Bosque de Dormideras (Mimosa sensitiva)',
    category: 'flora',
    x: -31,
    z: 431,
    discoverRadius: 24,
    color: '#5df27a',
  },
  {
    id: 'flora_epidendrum',
    name: 'Jardim de Orquídeas Epidendrum',
    category: 'flora',
    x: -61,
    z: 451,
    discoverRadius: 34,
    color: '#5df27a',
  },
  {
    id: 'flora_sabana_leste',
    name: 'Clareira de Bromélias Luminosas',
    category: 'flora',
    x: 74,
    z: 192,
    discoverRadius: 38,
    color: '#5df27a',
  },
  {
    id: 'flora_mirador',
    name: 'Orquídeas do Mirante Laime',
    category: 'flora',
    x: MIRADOR.x + 2,
    z: MIRADOR.z + 2,
    discoverRadius: 36,
    color: '#5df27a',
  },
  {
    id: 'flora_cume_brocchinia',
    name: 'Brocchinia Endêmica do Cume',
    category: 'flora',
    x: SUMMIT.entry.x + 10,
    z: SUMMIT.entry.z - 8,
    discoverRadius: 40,
    color: '#7dff9e',
  },

  // Formações rochosas icônicas
  {
    id: 'rocha_jaspe',
    name: 'Pedras de Jaspe Vermelho do Carrao',
    category: 'rocha',
    x: 16,
    z: 122,
    discoverRadius: 42,
    color: '#e69652',
  },
  {
    id: 'rocha_rampa',
    name: 'Paredão de Quartzo de La Rampa',
    category: 'rocha',
    x: RAMP[0].x,
    z: RAMP[0].z,
    discoverRadius: 44,
    color: '#e69652',
  },
  {
    id: 'rocha_fenda',
    name: 'Fenda das Nuvens',
    category: 'rocha',
    x: SUMMIT.chasm.x,
    z: SUMMIT.chasm.z,
    discoverRadius: 38,
    color: '#f0a860',
  },
  {
    id: 'rocha_labirinto',
    name: 'Labirinto de Rocha Negra',
    category: 'rocha',
    x: SUMMIT.mazeIn.x,
    z: SUMMIT.mazeIn.z,
    discoverRadius: 42,
    color: '#f0a860',
  },
  {
    id: 'rocha_wazaca',
    name: 'Ruínas da Árvore Wazacá',
    category: 'rocha',
    x: SUMMIT.wazaca.x,
    z: SUMMIT.wazaca.z,
    discoverRadius: 46,
    color: '#f5be6b',
  },

  // Maravilha hídrica e campo de cristais
  {
    id: 'cachoeira_poza',
    name: 'Poça de Kerepakupai Vená',
    category: 'cachoeira',
    x: POZA.x,
    z: POZA.z,
    discoverRadius: 54,
    color: '#5be2ff',
  },
  {
    id: 'cristal_valle',
    name: 'Vale dos Cristais de Quartzo',
    category: 'cristal',
    x: SUMMIT.crystals.x,
    z: SUMMIT.crystals.z,
    discoverRadius: 44,
    color: '#c98cff',
  },
];

const CATEGORY_TOAST: Record<DiscoveryCategory, { icon: string; label: string }> = {
  flora: { icon: '🌿', label: 'Flora rara descoberta' },
  rocha: { icon: '🪨', label: 'Formação rochosa descoberta' },
  cachoeira: { icon: '💧', label: 'Queda d’água descoberta' },
  cristal: { icon: '💎', label: 'Formação de cristais descoberta' },
};

/**
 * Sistema de descoberta por proximidade para indicadores visuais no minimapa:
 * pontos de interesse permanecem ocultos até o jogador se aproximar o suficiente
 * para descobri-los, exibindo então ícones distintos e um pulso de descoberta.
 */
export class DiscoveryTracker {
  private discovered = new Set<string>();
  private pulseTimers = new Map<string, number>();

  sync(savedIds: string[] = []) {
    this.discovered.clear();
    for (const id of savedIds) this.discovered.add(id);
  }

  isDiscovered(id: string): boolean {
    return this.discovered.has(id);
  }

  getDiscoveredIds(): string[] {
    return Array.from(this.discovered);
  }

  getDiscoveredCount(): number {
    return this.discovered.size;
  }

  /**
   * Atualiza proximidade e pulsos visuais.
   * Dispara `onDiscover` apenas na primeira vez que o jogador entra no raio do ponto.
   */
  update(
    dt: number,
    playerX: number,
    playerZ: number,
    isPlaying: boolean,
    onDiscover?: (poi: DiscoveryPOI, toastHtml: string) => void,
  ): MinimapDiscoveryMark[] {
    const out: MinimapDiscoveryMark[] = [];

    for (const [id, rem] of this.pulseTimers.entries()) {
      const next = rem - dt;
      if (next <= 0) this.pulseTimers.delete(id);
      else this.pulseTimers.set(id, next);
    }

    for (let i = 0; i < DISCOVERY_POIS.length; i++) {
      const poi = DISCOVERY_POIS[i];
      const dist = Math.hypot(poi.x - playerX, poi.z - playerZ);

      if (isPlaying && !this.discovered.has(poi.id) && dist <= poi.discoverRadius) {
        this.discovered.add(poi.id);
        this.pulseTimers.set(poi.id, 4.8);
        const meta = CATEGORY_TOAST[poi.category];
        onDiscover?.(poi, `${meta.icon} <b>${meta.label}:</b> ${poi.name}`);
      }

      if (this.discovered.has(poi.id)) {
        const nearby = dist <= poi.discoverRadius * 1.45;
        const pulseRem = this.pulseTimers.get(poi.id) ?? 0;
        const pulse = pulseRem > 0 ? Math.min(1, pulseRem / 4.8) : nearby ? 0.35 : 0;
        out.push({
          id: poi.id,
          x: poi.x,
          z: poi.z,
          color: poi.color,
          kind: poi.category,
          label: poi.name,
          pulse,
          nearby,
        });
      }
    }

    return out;
  }
}
