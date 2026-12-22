/* どんぶりとサイコロの3D表示。軌道は throw.js が計算したものを再生するだけ */
import * as T from './three.mjs';
import {SIZE,FPS,INNER,OUTER,TABLE,FACES,HOLD,hand,unpack} from './throw.js?v=4';
const PIPS={1:[[50,50]],2:[[28,28],[72,72]],3:[[25,25],[50,50],[75,75]],4:[[27,27],[73,27],[27,73],[73,73]],5:[[26,26],[74,26],[50,50],[26,74],[74,74]],6:[[28,24],[72,24],[28,50],[72,50],[28,76],[72,76]]};
const paint=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t};
function face(n){return paint(256,256,g=>{g.fillStyle='#fffaf0';g.fillRect(0,0,256,256);
 for(const [x,y] of PIPS[n]){const X=x*2.56,Y=y*2.56,r=n===1?48:26,G=g.createRadialGradient(X-r*.25,Y-r*.35,r*.1,X,Y,r);
  n===1?(G.addColorStop(0,'#b3140d'),G.addColorStop(1,'#e2271c')):(G.addColorStop(0,'#0c0a14'),G.addColorStop(1,'#2b2740'));
  g.fillStyle='#d9ceb8';g.beginPath();g.arc(X+1.5,Y+2.5,r+2,0,7);g.fill();g.fillStyle=G;g.beginPath();g.arc(X,Y,r,0,7);g.fill()}})}
function rounded(s,r){const g=new T.BoxGeometry(s,s,s,8,8,8),p=g.attributes.position,n=g.attributes.normal,h=s/2-r,v=new T.Vector3(),c=new T.Vector3();
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);c.copy(v).clampScalar(-h,h);v.sub(c).normalize();n.setXYZ(i,v.x,v.y,v.z);v.multiplyScalar(r).add(c);p.setXYZ(i,v.x,v.y,v.z)}return g}
export function create(box,calm){
 const gl=new T.WebGLRenderer({antialias:true,alpha:true});gl.setPixelRatio(Math.min(2,devicePixelRatio));gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFSoftShadowMap;
 gl.toneMapping=T.NoToneMapping;gl.domElement.id='gl';box.append(gl.domElement);
 const sc=new T.Scene(),cam=new T.PerspectiveCamera(31,1,1,80);
 /* 写り込み用の小さな部屋 */
 const room=new T.Scene();room.background=new T.Color('#8a7470');
 const lamp=(x,y,z,w,h,k)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(k,k,k*.95),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);room.add(m)};
 lamp(-6,9,-4,6,4,5);lamp(8,6,3,3,6,2);const pm=new T.PMREMGenerator(gl);sc.environment=pm.fromScene(room,.03).texture;pm.dispose();
 sc.add(new T.HemisphereLight('#ffffff','#e0b8ac',2));
 const sun=new T.DirectionalLight('#fff8ec',2.7);sun.position.set(-4,20,-3.5);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:4,far:32});sun.shadow.radius=4;sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;sc.add(sun);
 /* どんぶり */
 const glaze=o=>new T.MeshStandardMaterial({roughness:.16,metalness:0,envMapIntensity:.45,side:T.DoubleSide,...o}),V=a=>a.map(([r,y])=>new T.Vector2(r,y));
 const add=(g,m,cast)=>{const o=new T.Mesh(g,m);o.receiveShadow=true;o.castShadow=!!cast;sc.add(o);return o};
 add(new T.LatheGeometry(V([...INNER,...OUTER]),96),glaze({color:'#f3f6fc'}),true);
 const at=r=>{const i=INNER.findIndex(p=>p[0]>=r),[a,b]=[INNER[i-1],INNER[i]],t=(r-a[0])/(b[0]-a[0]);return a[1]+(b[1]-a[1])*t};
 const band=(r0,r1,tex)=>{const q=[];for(let i=0;i<=8;i++){const r=r0+(r1-r0)*i/8;q.push([r-.012,at(r)+.012])}return add(new T.LatheGeometry(V(q),96),glaze(tex.isTexture?{map:tex}:{color:tex}))};
 const key=paint(128,128,g=>{g.fillStyle='#f3f6fc';g.fillRect(0,0,128,128);g.strokeStyle='#1f3a8a';g.lineWidth=11;g.lineCap='square';g.beginPath();g.moveTo(14,112);g.lineTo(14,18);g.lineTo(108,18);g.lineTo(108,92);g.lineTo(46,92);g.lineTo(46,52);g.lineTo(76,52);g.stroke()});
 key.wrapS=T.RepeatWrapping;key.repeat.set(36,1);
 band(4.36,4.46,'#1f3a8a');band(3.72,4.24,key);band(3.5,3.6,'#1f3a8a');band(2.62,2.66,'#6d83bd');
 const crest=paint(512,512,g=>{g.translate(256,256);g.fillStyle='#4a64ab';for(let i=0;i<5;i++){g.beginPath();g.moveTo(0,-20);g.bezierCurveTo(-95,-80,-95,-190,-34,-226);g.lineTo(0,-192);g.lineTo(34,-226);g.bezierCurveTo(95,-190,95,-80,0,-20);g.fill();g.rotate(Math.PI*2/5)}});
 const cr=add(new T.CircleGeometry(1.35,48),glaze({map:crest,transparent:true,opacity:.6,side:T.FrontSide}));cr.rotation.x=-Math.PI/2;cr.position.y=.012;
 const floor=add(new T.PlaneGeometry(60,60),new T.ShadowMaterial({color:'#4a0a04',opacity:.5}));floor.rotation.x=-Math.PI/2;floor.position.y=TABLE;
 /* サイコロ */
 const geo=rounded(SIZE,.13),mats=FACES.map(n=>new T.MeshStandardMaterial({map:face(n),roughness:.28,envMapIntensity:.4}));
 const dice=[0,1,2].map(()=>add(geo,mats,true));
 const HOME={p:new T.Vector3(0,22,11.2),t:new T.Vector3(0,1.5,.3)},goal={p:HOME.p.clone(),t:HOME.t.clone()},look=HOME.t.clone();cam.position.copy(HOME.p);
 const low=()=>{if(calm())return aim(false);goal.p.set(0,18.6,16.2);goal.t.set(0,1.6,.5)},aim=on=>{if(!on){goal.p.copy(HOME.p);goal.t.copy(HOME.t);return}
  const c=new T.Vector3();let n=0;for(const d of dice)if(d.position.y>-.1&&Math.hypot(d.position.x,d.position.z)<4.4){c.add(d.position);n++}
  if(n<3)return aim(false);c.divideScalar(3);const far=Math.max(...dice.map(d=>d.position.distanceTo(c))),D=Math.min(1,Math.max(.76,(far+1.6)/4.6));goal.t.copy(c).multiplyScalar(.8);goal.p.set(c.x*.8,22*D,c.z*.8+6.5*D)};
 /* 「動きを減らす」設定ではカメラの移動だけ省く。サイコロの動きは遊びの中身なので省かない */
 let grip=null,play=null,raf=0,last=0,sway=0;const hp=new T.Vector3(),q=new T.Quaternion(),q2=new T.Quaternion(),ax=new T.Vector3();
 const wake=()=>{raf||=requestAnimationFrame(loop)};
 function put(F,t){const n=F.length/21,x=Math.min(n-1,t),i=Math.floor(x),j=Math.min(n-1,i+1),u=x-i;
  dice.forEach((d,k)=>{const a=i*21+k*7,b=j*21+k*7;d.position.set(...[0,1,2].map(m=>(F[a+m]+(F[b+m]-F[a+m])*u)/1000));
   d.quaternion.set(F[a+3],F[a+4],F[a+5],F[a+6]).normalize().slerp(q.set(F[b+3],F[b+4],F[b+5],F[b+6]).normalize(),u)})}
 function loop(now){raf=0;const dt=Math.min(.05,(now-last)/1000||.016);last=now;let on=false;
  if(grip){on=true;sway+=dt;const g=grip()||HOLD,[x,y,z]=hand(g.x,g.y),ox=hp.x,oz=hp.z;hp.lerp(ax.set(x,y,z),1-Math.exp(-dt*20));
   const mx=(hp.x-ox)/dt,mz=(hp.z-oz)/dt;
   dice.forEach((d,i)=>{const a=i*2.094+sway*2.2,w=sway*19+i*2;d.position.lerp(ax.set(hp.x+.85*Math.cos(a)+Math.sin(w)*.13,hp.y+i*.28+Math.sin(w*1.3)*.2,hp.z+.85*Math.sin(a)+Math.cos(w*.9)*.13),1-Math.exp(-dt*24));
    ax.set(mz*.5+6+i*2,4-i*3,-mx*.5+5-i);const l=ax.length();d.quaternion.premultiply(q.setFromAxisAngle(ax.divideScalar(l),l*dt))})}
  if(play){on=true;play.t0??=now;const t=(now-play.t0)/1000*FPS,n=play.F.length/21;put(play.F,t);
   const b=1-Math.min(1,t/4);if(b>0)dice.forEach((d,i)=>{d.position.lerp(play.from[i].p,b*b);q2.copy(d.quaternion);d.quaternion.slerp(play.from[i].q,b*b)});
   while(play.h.length&&play.h[0][0]<=t)play.hit(play.h.shift()[1]);
   if(!play.zoom&&t>=n-(calm()?0:12)){play.zoom=1;aim(true)}
   if(t>=n+(calm()?12:6)){const ok=play.ok;play=null;ok()}}
  const k=calm()?1:1-Math.exp(-dt*(play?.zoom||!play?6:4));cam.position.lerp(goal.p,k);look.lerp(goal.t,k);cam.lookAt(look);
  if(cam.position.distanceTo(goal.p)>.01||look.distanceTo(goal.t)>.005)on=true;
  gl.render(sc,cam);if(on)wake()}
 const size=()=>{const w=gl.domElement.clientWidth;if(w){gl.setSize(w,w,false);wake()}},ro=new ResizeObserver(size);ro.observe(gl.domElement);
 const UP={1:[0,0,0],6:[Math.PI,0,0],2:[0,0,Math.PI/2],5:[0,0,-Math.PI/2],3:[-Math.PI/2,0,0],4:[Math.PI/2,0,0]};
 return{
  hold(f){play=null;grip=f;hp.copy(dice[0].position).add(dice[1].position).add(dice[2].position).divideScalar(3);low();last=performance.now();wake()},
  free(){grip=null},
  toss(a,h,hit){grip=null;low();let F;try{F=unpack(a)}catch{return Promise.resolve()}
   return new Promise(ok=>{play={F,h:h.slice(),hit,ok,from:dice.map(d=>({p:d.position.clone(),q:d.quaternion.clone()}))};wake()})},
  rest(n,a,near){grip=null;play=null;let done=false;if(a)try{put(unpack(a),1e9);done=true}catch{}
   if(!done)n.forEach((v,i)=>{const t=i*2.094-1.57;dice[i].position.set(.9*Math.cos(t),SIZE/2,.9*Math.sin(t));dice[i].quaternion.setFromEuler(new T.Euler(0,i*.7+.4,0)).multiply(q.setFromEuler(new T.Euler(...UP[v])))});
   aim(near);wake()},
  away(){aim(false);wake()},
  tops(){return dice.map(d=>{const v=[];[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].forEach((e,i)=>v.push([new T.Vector3(...e).applyQuaternion(d.quaternion).y,FACES[i]]));return v.sort((a,b)=>b[0]-a[0])[0][1]})}}}
