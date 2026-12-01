import { heightAt } from '../game/src/world/terrain';
for (let t=0;t<=1;t+=0.02){ const x=-24+(0+24)*t, z=432+(330-432)*t; const h=heightAt(x,z); if (h<0.5) console.log(t.toFixed(2), x.toFixed(1), z.toFixed(1), h.toFixed(2)); if (h<-2) break; }
