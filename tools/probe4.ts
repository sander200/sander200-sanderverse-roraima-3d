import { heightAt } from '../game/src/world/terrain';
import { POI } from '../game/src/world/layout';
const step=2, N=500;
const key=(i:number,j:number)=>i*N+j;
const toI=(x:number)=>Math.round((x+500)/step);
const start=[toI(POI.canoeStart.x),toI(POI.canoeStart.z)];
const seen=new Set<number>([key(start[0],start[1])]); const q=[start];
let found=false;
while(q.length){ const [i,j]=q.shift()!; const x=i*step-500,z=j*step-500;
  if (Math.hypot(x-POI.isla.x,z-POI.isla.z)<20){found=true;break;}
  for (const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){ const ni=i+di,nj=j+dj; const k=key(ni,nj); if(seen.has(k))continue; const nx=ni*step-500,nz=nj*step-500; if(heightAt(nx,nz)< -1.2){seen.add(k);q.push([ni,nj]);} } }
console.log('canoe start depth', heightAt(POI.canoeStart.x,POI.canoeStart.z).toFixed(2),'reach isla:',found, 'cells', seen.size);
console.log('laguna land', heightAt(POI.start.x+10,POI.start.z-4).toFixed(2), 'isla land', heightAt(POI.islaLand.x,POI.islaLand.z).toFixed(2));
