import { heightAt, slopeAt } from '../game/src/world/terrain';
import { POI, MESAS } from '../game/src/world/layout';
for (const [k,v] of Object.entries(POI)) if (typeof v==='object') console.log(k, v, heightAt(v.x,v.z).toFixed(2));
// wall at x=62
for (let z=-260; z<-170; z+=3) console.log('z',z, heightAt(62,z).toFixed(1), slopeAt(62,z).toFixed(2));
console.log(MESAS.length);
