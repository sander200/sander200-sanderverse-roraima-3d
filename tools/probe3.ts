import { heightAt, slopeAt } from '../game/src/world/terrain';
const c=[[-56,64],[-15,55],[-52,72],[40,-195],[34,-185],[85,-190],[90,-180]];
for (const [x,z] of c) console.log(x,z,heightAt(x,z).toFixed(2),slopeAt(x,z).toFixed(2));
