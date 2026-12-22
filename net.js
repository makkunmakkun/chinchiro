/* 卓の通信。公開MQTT中継を2つ同時に使い、中身は卓の合言葉(URLの#以降)で暗号化する。
   ゲーム本体には「全員の状態の一覧」だけを見せる。 */
{
const BROKERS=window.CHIN_BROKERS||['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt'];
const code=()=>[...crypto.getRandomValues(new Uint8Array(12))].map(b=>'abcdefghjkmnpqrstuvwxyz23456789'[b%31]).join('');
const now=location.hash.slice(1),table=/^[a-z0-9]{8,32}$/.test(now)?now:code();
if(table!==now)history.replaceState(null,'','#'+table);
addEventListener('hashchange',()=>location.reload());
const E=new TextEncoder,D=new TextDecoder;

async function open(){
 const bits=new Uint8Array(await crypto.subtle.digest('SHA-512',E.encode('chinchiro1:'+table)));
 const topic='chinchiro1/'+[...bits.slice(0,16)].map(b=>b.toString(16).padStart(2,'0')).join('');
 const key=await crypto.subtle.importKey('raw',bits.slice(32),'AES-GCM',false,['encrypt','decrypt']);
 const seal=async o=>{const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,E.encode(JSON.stringify(o)))),r=new Uint8Array(12+c.length);r.set(iv);r.set(c,12);return r};
 const unseal=async b=>JSON.parse(D.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},key,b.slice(12))));
 const peer=code(),born=Date.now(),others=new Map(),fns=[],conns=[];
 let mine={},n=0,timer=0,fire=0,up=false;
 const self=()=>({peer,presence:mine,sameTab:true,isMe:true,kind:'viewer'});
 const peers=()=>[self(),...others.values()];
 const changed=()=>{fire||=setTimeout(()=>{fire=0;fns.forEach(f=>f({peers:peers()}))},20)};
 const bye=await seal({t:'bye',peer});
 const clients=BROKERS.map(url=>mqtt.connect(url,{clientId:'cc_'+code(),clean:true,keepalive:20,reconnectPeriod:2500,connectTimeout:8000,will:{topic,payload:bye,qos:0,retain:false}}));
 const post=async o=>{const b=await seal(o);clients.forEach(c=>c.connected&&c.publish(topic,b))};
 const send=()=>{clearTimeout(timer);timer=0;return post({t:'p',peer,born,n:++n,p:mine})};
 const soon=()=>{timer||=setTimeout(send,12)};
 const status=()=>{const v=clients.some(c=>c.ready);if(v!==up){up=v;conns.forEach(f=>f(v))}};
 async function hear(b){let m;try{m=await unseal(new Uint8Array(b))}catch{return}
  if(!m||typeof m.peer!=='string'||m.peer===peer)return;
  if(m.t==='bye'){others.delete(m.peer);return changed()}
  if(m.t==='hi')return soon();
  if(m.t!=='p'||!m.p||typeof m.p!=='object')return;
  const old=others.get(m.peer);if(old&&old.n>=m.n)return;
  for(const [k,o] of others)if(k!==m.peer&&m.p.pid&&o.presence.pid===m.p.pid){if(o.born>m.born)return;others.delete(k)}
  if(!old&&others.size>=40)return;
  others.set(m.peer,{peer:m.peer,presence:m.p,sameTab:false,isMe:false,kind:'viewer',n:m.n,born:m.born,at:Date.now()});changed()}
 clients.forEach(c=>{
  c.on('connect',()=>c.subscribe(topic,e=>{if(e)return;c.ready=true;status();post({t:'hi',peer});send()}));
  c.on('close',()=>{c.ready=false;status()});c.on('error',()=>{});c.on('message',(_,b)=>hear(b))});
 let beat=Date.now();
 setInterval(()=>{const t=Date.now(),slept=t-beat>9000;beat=t;
  if(slept){for(const o of others.values())o.at=t;post({t:'hi',peer})}
  else if(up){let d=0;for(const [k,o] of others)if(t-o.at>16000){others.delete(k);d=1}if(d)changed()}
  send()},4000);
 addEventListener('pagehide',()=>clients.forEach(c=>c.connected&&c.publish(topic,bye)));
 addEventListener('pageshow',e=>{if(e.persisted)send()});
 return{peers,connected:()=>up,
  onPeers(f){fns.push(f);changed()},onConnection(f){conns.push(f);setTimeout(()=>f(up))},
  presence(x){for(const k in x)if(x[k]===null)delete mine[k];else mine[k]=x[k];mine={...mine};changed();soon();return Promise.resolve()}};
}
window.CHIN={table,url:location.href};
window.claude={use:n=>n==='room'?open():null};
}
