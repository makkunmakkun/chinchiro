/* サイコロの物理。投げ方から落ち着くまでを一気に計算し、軌道と、止まって上を向いた面を返す */
import RAPIER from './rapier.mjs';
await RAPIER.init();
export const SIZE=1.1,FPS=40,RIM=4.6;
/* どんぶりの断面 [半径, 高さ]。内側の底から縁を回って外側の高台まで */
export const INNER=[[0,0],[1.5,0]];
for(let i=1;i<=11;i++){const t=i/11;INNER.push([1.5+3.1*t,3.1*t**2.1])}
export const OUTER=[[4.72,3.16],[4.82,3.08],[4.6,2.5],[4.1,1.5],[3.4,.6],[2.5,-.1],[2.2,-.2],[2.1,-.6]];
export const TABLE=-.6;
/* 面の向き: +x,-x,+y,-y,+z,-z */
export const FACES=[2,5,1,6,3,4];
const mesh=(()=>{const P=[...INNER,...OUTER],N=36,v=[],ix=[];
 P.forEach(([r,y])=>{for(let k=0;k<N;k++){const a=k/N*Math.PI*2;v.push(r*Math.cos(a),y,r*Math.sin(a))}});
 /* 底の平らな所(最初の輪)は円盤で受ける */
 for(let i=1;i<P.length-1;i++)for(let k=0;k<N;k++){const a=i*N+k,b=i*N+(k+1)%N,c=a+N,d=b+N;ix.push(a,b,c);ix.push(b,d,c)}
 return[new Float32Array(v),new Uint32Array(ix)]})();
export function up(q){const {x,y,z,w}=q,Y=[2*(x*y+w*z),1-2*(x*x+z*z),2*(y*z-w*x)];let b=0,f=0;
 Y.forEach((v,i)=>{if(Math.abs(v)>b){b=Math.abs(v);f=FACES[i*2+(v>0?0:1)]}});return{face:f,flat:b}}
const R=(a=1)=>(Math.random()*2-1)*a;
function quat(){const a=Math.random(),b=Math.random()*6.2832,c=Math.random()*6.2832,s=Math.sqrt(1-a),t=Math.sqrt(a);return{x:s*Math.sin(b),y:s*Math.cos(b),z:t*Math.sin(c),w:t*Math.cos(c)}}
/* 手に持った位置。どんぶりの手前の外側で、ここから投げ入れる */
export const HOLD={x:0,y:.35};
const lim=(x,a,b)=>Math.max(a,Math.min(b,x));
export const hand=(x,y)=>[lim(x*7.5,-3.2,3.2),4.6,lim(4.9+y*2.5,5.2,5.8)];
/* 重い世界作りは最初の1回だけ。投げるたびにサイコロだけ入れ替える */
const w=new RAPIER.World({x:0,y:-48,z:0});w.timestep=1/120;
{const fix=w.createRigidBody(RAPIER.RigidBodyDesc.fixed());
 w.createCollider(RAPIER.ColliderDesc.trimesh(...mesh).setFriction(.28).setRestitution(.58),fix);
 w.createCollider(RAPIER.ColliderDesc.cylinder(.1,1.55).setTranslation(0,-.1,0).setFriction(.28).setRestitution(.58),fix);
 w.createCollider(RAPIER.ColliderDesc.cuboid(60,1,60).setTranslation(0,TABLE-1,0).setFriction(.8).setRestitution(.3),fix)}
const high=r=>r<=1.5?0:3.1*Math.min(1.06,(r-1.5)/3.1)**2.1;
/* 飛ぶ距離は速さで決まる。弱いと手前に落ち、強すぎると飛び越える。ease>0 は、こぼれない設定のとき中へ寄せる量 */
function aim(f,ease){const s=Math.hypot(f[2],f[3])||1,D=.6+1.2*s,[x,y,z]=hand(f[0],f[1]);
 let tx=x+f[2]/s*D,tz=z+f[3]/s*D;tx+=(0-tx)*ease;tz+=(-1-tz)*ease;
 const dx=tx-x,dz=tz-z,d=Math.hypot(dx,dz)||1,t=.4+.022*d,r=Math.hypot(tx,tz),v=d/t;
 return{x,y,z,vx:dx/t,vz:dz/t,vy:((r<RIM?high(r):tz<0?3.1:TABLE)+.5-y+24*t*t)/t,dx:dx/d,dz:dz/d,v}}
function once(f,ease){
 const A=aim(f,ease),a0=Math.random()*6.28,h=SIZE/2;
 const dice=[0,1,2].map(i=>{const a=a0+i*2.094,j=.95+Math.random()*.1;
  const b=w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(A.x+.85*Math.cos(a),A.y+i*.28,A.z+.85*Math.sin(a)).setRotation(quat())
   .setLinvel(A.vx*j+R(.8),A.vy+R(.8),A.vz*j+R(.8)).setAngvel({x:A.dz*A.v*1.3+R(8),y:R(8),z:-A.dx*A.v*1.3+R(8)}).setCcdEnabled(true).setAngularDamping(.35).setLinearDamping(.08));
  w.createCollider(RAPIER.ColliderDesc.roundCuboid(h-.12,h-.12,h-.12,.12).setFriction(.28).setRestitution(.45).setDensity(1),b);return b});
 const fr=[],hits=[];let calm=0,pv=dice.map(b=>b.linvel()),lastHit=-9,done=false;
 for(let n=0;n<=560;n++){
  if(n%3===0)fr.push(dice.map(b=>[b.translation(),b.rotation()]));
  w.step();let m=0,j=0;
  dice.forEach((b,i)=>{const v=b.linvel(),o=b.angvel();m=Math.max(m,Math.hypot(v.x,v.y,v.z),Math.hypot(o.x,o.y,o.z));
   j=Math.max(j,Math.hypot(v.x-pv[i].x,v.y-pv[i].y+.5,v.z-pv[i].z));pv[i]=v});
  if(j>1.6&&n-lastHit>5&&hits.length<40){hits.push([Math.round(n/3),Math.min(9,Math.round(j))]);lastHit=n}
  calm=m<.12?calm+1:0;if(calm>14){done=true;break}}
 const end=dice.map(b=>{const p=b.translation();return{...up(b.rotation()),out:Math.hypot(p.x,p.z)>RIM-.2||p.y<-.1}});dice.forEach(b=>w.removeRigidBody(b));
 return{fr,hits,done,end,out:end.some(e=>e.out),lean:end.some(e=>!e.out&&e.flat<.9),flat:Math.min(...end.map(e=>e.out?1:e.flat))}}
/* 傾いたまま止まったら読めないので、投げ直して読める軌道だけを使う */
export function toss(f,spill,info){
 if(!f){const a=(Math.random()-.5)*.4,s=3.7+Math.random()*1.6;f=[HOLD.x,HOLD.y,s*Math.sin(a),-s*Math.cos(a)]}
 let best=null,ease=0;
 for(let n=1;n<=14;n++){const r=once(f,ease);if(info){info.n++;r.lean&&info.lean++;r.done||info.late++}
  const ok=spill||!r.out;if(r.out&&!spill)ease=Math.min(1,ease+.25);
  if(ok&&(!best||r.flat>best.flat))best=r;
  if(ok&&r.done&&!r.lean){best=r;break}}
 if(!best)return null;
 return{dice:best.end.map(e=>e.face),spill:best.out,a:pack(best.fr),h:best.hits,ms:Math.round((best.fr.length-1)/FPS*1000)}}
function pack(fr){const o=new Int16Array(fr.length*21);let i=0;const c=x=>Math.max(-32767,Math.min(32767,Math.round(x)));
 for(const F of fr)for(const [p,q] of F){o[i++]=c(p.x*1000);o[i++]=c(p.y*1000);o[i++]=c(p.z*1000);for(const v of[q.x,q.y,q.z,q.w])o[i++]=c(v*32767)}
 const b=new Uint8Array(o.buffer);let s='';for(let k=0;k<b.length;k+=8192)s+=String.fromCharCode(...b.subarray(k,k+8192));return btoa(s)}
/* 軌道の最後の姿勢から出目を読み直す */
export function ends(a){const F=unpack(a),o=F.length-21;return[0,7,14].map(i=>up({x:F[o+i+3]/32767,y:F[o+i+4]/32767,z:F[o+i+5]/32767,w:F[o+i+6]/32767}).face)}
export function unpack(a){const s=atob(a),b=Uint8Array.from(s,c=>c.charCodeAt(0));if(b.length%42||!b.length)throw 0;return new Int16Array(b.buffer)}
