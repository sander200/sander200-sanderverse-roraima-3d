import { heightAt, slopeAt, distToRiver } from '../game/src/world/terrain';
import { GALLERY } from '../game/src/data/content';
for (const g of GALLERY) console.log(g.id, g.pos, heightAt(g.pos.x,g.pos.z).toFixed(2), 'slope', slopeAt(g.pos.x,g.pos.z).toFixed(2), 'river', distToRiver(g.pos.x,g.pos.z).toFixed(1));
// path check from isla land to mirador
for (let i=0;i<=10;i++){ const x=66+(104-66)*i/10, z=-116+(-150+116)*i/10; console.log('path',x.toFixed(0),z.toFixed(0),heightAt(x,z).toFixed(1), slopeAt(x,z).toFixed(2)); }
// canoe path along river: min depth along polyline
