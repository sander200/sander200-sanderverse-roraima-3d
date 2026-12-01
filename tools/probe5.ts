import { heightAt, slopeAt } from '../game/src/world/terrain';
import { GALLERY } from '../game/src/data/content';
import { POI } from '../game/src/world/layout';
let mx=0; for (let i=0;i<=20;i++){ const x=66+(104-66)*i/20, z=-116+(-150+116)*i/20; mx=Math.max(mx,slopeAt(x,z)); }
console.log('max slope isla->mirador', mx.toFixed(2), 'mirador h', heightAt(104,-150).toFixed(1));
for (let z=-160; z>-235; z-=10) console.log('line z',z, heightAt(104+(62-104)*(z+150)/(-82), z).toFixed(1));
for (const g of GALLERY) console.log(g.id, heightAt(g.pos.x,g.pos.z).toFixed(1), slopeAt(g.pos.x,g.pos.z).toFixed(2));
console.log('islaLand', heightAt(POI.islaLand.x,POI.islaLand.z).toFixed(2), 'isla', heightAt(POI.isla.x,POI.isla.z).toFixed(2), 'abuelo', heightAt(POI.abuelo.x,POI.abuelo.z).toFixed(1));
