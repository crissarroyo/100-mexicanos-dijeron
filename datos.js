/* Lo que sabe el juego: quién está, en qué paso va y cómo se avanza. También la conexión a la base.
   Un juego es un renglón de la base: juegos/CÓDIGO. Las reglas (database.rules.json) revisan otra vez quién puede hacer cada cosa.
   juego/s guarda el estado completo en texto; juego/x avanza de uno en uno, así que un toque repetido nunca cumple dos pasos */
const LARGO=18,VIDA=3*864e5,META=200;
const azar=n=>crypto.getRandomValues(new Uint32Array(1))[0]%n,TS={'.sv':'timestamp'};
const revuelve=L=>{L=[...L];for(let i=L.length-1;i>0;i--){const j=azar(i+1);[L[i],L[j]]=[L[j],L[i]]}return L};
/* Códigos sin vocales, para que no formen palabras */
const LETRAS='BCDFGHJKLMNPQRSTVWXZ',codigo=(n=4)=>Array.from({length:n},()=>LETRAS[azar(LETRAS.length)]).join(''),limpia=c=>String(c||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4);
/* Monito de quien no escogió: siempre el mismo para la misma persona */
const suerte=s=>{let h=7;for(const c of String(s))h=(h*31+c.charCodeAt(0))>>>0;return h%100};
/* Cuánto vale cada ronda y cuántos segundos dura cada vuelta del Dinero Rápido */
const RONDAS={3:[1,2,3],5:[1,1,1,2,3]},RELOJ={r:[20,25],n:[30,35],c:[45,50]},FAM=['Familia Rosa','Familia Turquesa'];
/* Segundos desde que se confirma un paso. La tele y los celulares usan los mismos.
   abre: el suspenso antes de que una respuesta se empiece a escribir; letras: lo que tarda en escribirse; corta: lo mismo en las que faltaron; tacha: lo que dura la equis; resto: cada cuánto sale una de las que faltaron; cuenta: el 3, 2, 1 antes del reloj; punto: el suspenso antes de los puntos del Dinero Rápido */
const TMP={fam:7.5,llama:3.2,abre:.4,letras:.65,corta:.45,tacha:1.7,resto:.75,cuenta:3.4,punto:.7,fila:2.9};

/* ---- Entender lo que escribieron ---- */
const llana=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
const VACIAS=new Set('el la los las un una unos unas mi mis tu tus su sus de del al a en con para por y o que se le lo me es muy pues como creo algo'.split(' '));
const raiz=w=>w.length>4&&/[^aeiou]es$/.test(w)?w.slice(0,-2):w.length>3&&/s$/.test(w)?w.slice(0,-1):w;
const claves=s=>{const L=llana(s).split(' '),K=L.filter(w=>w&&!VACIAS.has(w)).map(raiz);return K.length?K:L.filter(Boolean)};
/* Cuántas letras hay que cambiar para que dos palabras queden iguales */
const lejos=(a,b)=>{if(Math.abs(a.length-b.length)>2)return 9;let p=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){const q=[i];for(let j=1;j<=b.length;j++)q[j]=Math.min(p[j]+1,q[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=q}return p[b.length]};
const cerca=(a,b)=>a===b||Math.min(a.length,b.length)>=5&&(a[0]===b[0]||Math.min(a.length,b.length)>=7)&&lejos(a,b)<=(Math.min(a.length,b.length)>=8?2:1);
/* Dice a qué respuesta se parece lo que escribieron: su número, o -1. R: [[respuesta, puntos, [otras formas]]] */
function entiende(txt,R){
 const e=claves(txt),E=e.join(' ');if(!E)return-1;let mejor=-1,nota=0;
 R.forEach((r,i)=>{for(const f of[r[0],...(r[2]||[])]){const k=claves(f),K=k.join(' ');let n=0;
  if(E===K)n=100;
  else if(E.replace(/ /g,'')===K.replace(/ /g,''))n=96;
  else if(k.length===e.length&&k.every((w,j)=>cerca(w,e[j])))n=90;
  else if(k.every(w=>e.some(z=>cerca(z,w))))n=70+Math.min(12,k.join('').length)-Math.min(9,e.length-k.length);
  else if(e.length<=2&&e.join('').length>=4&&e.every(w=>k.some(z=>cerca(z,w))))n=52+Math.min(9,e.join('').length)-Math.min(8,k.length);
  if(n>nota){nota=n;mejor=i}}});
 return mejor}

/* Escoge n preguntas que no hayan salido. Si ya no alcanzan, completa con las que salieron hace más tiempo. rap: que sirvan para el Dinero Rápido */
function escogeP(P,u,n=1,rap=false){const L=P.filter(q=>!rap||q.f),nue=revuelve(L.filter(q=>!u.includes(q.id)));if(nue.length<n)nue.push(...u.map(id=>L.find(q=>q.id===id)).filter(Boolean).slice(0,n-nue.length));return nue.slice(0,n)}

let _s,_j;
const Q={
 gente:S=>Object.entries(S?.gente||{}).filter(x=>x[1]?.n&&x[1].n[0]!=='#').map(([p,x])=>({p,...x,a:x.a??suerte(p)})).sort((a,b)=>(a.t||0)-(b.t||0)||(a.p<b.p?-1:1)),
 /* Quien pide dirigir manda la clave de la tele en su renglón: «#1234». No es un jugador, así que no sale en ninguna lista */
 llaves:S=>Object.entries(S?.gente||{}).filter(x=>/^#\d{4}$/.test(x[1]?.n||'')).map(([p,x])=>({p,c:x.n.slice(1),t:x.t||0})),
 /* La tele hace el juego y lo cuida hasta que alguien da la clave. Mientras tanto nadie dirige */
 sinDir:S=>!!S&&(!S.org||S.org===S.tv&&!Q.cfg(S).aqui),
 /* Quién presenta: si quien organiza le pasó el control a alguien, esa persona. Si no, dirige quien organiza */
 pres:S=>S?.pres&&S.gente?.[S.pres]?S.pres:'',
 cfg(S){let c={};try{c=JSON.parse(S?.cfg?.s||'{}')||{}}catch(e){}return{r:c.r===3?3:5,tf:RELOJ[c.tf]?c.tf:'n',n:[0,1].map(i=>String(c.n?.[i]||'').slice(0,LARGO)||FAM[i]),aqui:!!c.aqui}},
 juegan:S=>Q.gente(S).filter(x=>x.p!==Q.pres(S)),
 /* Las dos familias, en el orden en que llegaron. A quien no tiene familia le toca la que lleve menos gente */
 fams(S){const F=[[],[]],L=Q.juegan(S),sin=[];for(const x of L)x.e===0||x.e===1?F[x.e].push(x):sin.push(x);for(const x of sin)F[F[1].length<F[0].length?1:0].push(x);return F},
 menor:S=>{const F=Q.fams(S);return F[1].length<F[0].length?1:0},
 /* El paso en el que va. e: etapa y f: momento; ab: lo que ya se destapó; tu: la familia que juega; pe: a quién le toca */
 j(S){const g=S?.juego,t=g?.s||'';if(t!==_s){_s=t;try{_j=JSON.parse(t)}catch(e){_j=null}}const v=_j||{};return{e:'',f:'',r:0,pts:[0,0],u:[],n:{},ab:[],du:[],di:[0,0],st:0,ul:null,...v,x:g?.x||0,t:g?.t||0}},
 nom:(S,v,p)=>S?.gente?.[p]?.n||v.n?.[p]?.[0]||'?',
 mono:(S,v,p)=>S?.gente?.[p]?.a??v.n?.[p]?.[1]??suerte(p),
 sig(F,p){const i=F.findIndex(x=>x.p===p);return F.length?F[(i+1)%F.length].p:null},
 /* Lo que hay en juego en esta ronda, sin multiplicar */
 pozo:v=>v.ab.reduce((a,x)=>a+(x&&!x[2]?x[1]:0),0),
 /* A quién se le pide algo en su celular, y qué: toca (el botón del duelo), di (escribir una respuesta) o jp (jugar o pasar) */
 pide(S,v){if(v.e==='duelo'){if(v.f==='lee')return{k:'toca',L:v.du};if(v.f==='resp')return{k:'di',L:[v.du[v.bz]]};if(v.f==='gana')return{k:'jp',L:[v.du[v.tu]]}}
  if(v.e==='juega')return{k:'di',L:[v.pe]};if(v.e==='robo')return{k:'di',L:Q.fams(S)[v.tu].map(x=>x.p)};if(v.e==='rap'&&v.f==='c')return{k:'di',L:[v.ps[v.vu]]};return{k:'',L:[]}},
 /* Lo que ya contestaron en este paso, el primero que llegó va primero */
 dijo(S,v){const q=Q.pide(S,v);return q.L.map(p=>[p,S?.resp?.[p]]).filter(([,r])=>r&&r.x===v.x).sort((a,b)=>(a[1].t||0)-(b[1].t||0)).map(([p,r])=>({p,v:r.v}))},
 total:v=>(v.ra||[]).flat().reduce((a,x)=>a+(x?.[1]||0),0),
 /* Lo que ya se enseñó en el Dinero Rápido. vi: respuestas a la vista; vp: puntos a la vista. d: segundos desde el último paso */
 /* Al acabar la ronda: cuándo sale el letrero de los puntos y cuándo empiezan las que faltaron. Si fue por una respuesta, primero se termina de escribir */
 paga:v=>v.ul?.t==='no'?1.3:TMP.abre+TMP.letras+.7,faltan:v=>Q.paga(v)+2,
 van:(v,d=99)=>{const n=(v.vp||0)-(v.f==='v'&&v.ul?.t==='pun'&&d<TMP.punto?1:0);return(v.ra||[]).reduce((s,L,k)=>s+L.reduce((a,x,i)=>a+(x&&(k<v.vu||i<n)?x[1]:0),0),0)},
 /* Después de la última ronda, si van empatados se juega otra que vale triple */
 vale:(S,r)=>RONDAS[Q.cfg(S).r][r-1]||3,
 luego(S,v){if(v.e!=='cobra')return'';return v.r>=Q.cfg(S).r&&v.pts[0]!==v.pts[1]?'final':'ronda'},
};

/* Cada paso arma un solo paquete de cambios que la base acepta completo o rechaza completo.
   Quien dirige es el único que conoce las respuestas: en d.R van las de la pregunta de esta ronda */
const W=(S,k,d={})=>{
 const v=Q.j(S),{x,t,...s}=v,F=Q.fams(S),R=d.R||[];
 const pon=(n,f={})=>{const z={...s,des:0,ul:null,...n};z.n={};for(const p of new Set([...(z.du||[]),z.pe,...(z.ps||[])].filter(Boolean)))z.n[p]=[Q.nom(S,v,p),Q.mono(S,v,p)];return{'juego/x':x+1,'juego/t':TS,'juego/s':JSON.stringify(z),resp:null,...f}};
 const usa=ids=>{const u=[...v.u.filter(q=>!ids.includes(q)),...ids].slice(-150);LS.set('vistos',u);return u};
 const pareja=()=>F.map((L,i)=>L.length?L[v.di[i]%L.length].p:null),abre=i=>{const ab=[...v.ab];ab[i]=[R[i][0],R[i][1]];return ab};
 /* Se acaba la ronda: la familia g se lleva el pozo y se enseñan las que faltaron (las que llevan un 1 al final no dieron puntos) */
 const cobra=(ab,g,n={})=>{const po=Q.pozo({ab})*v.mu,pts=[...v.pts];pts[g]+=po;return pon({e:'cobra',f:'',ab:R.map((r,i)=>ab[i]||[r[0],r[1],1]),ga:g,po,pts,pe:null,...n},{['hist/'+Date.now().toString(36)+codigo(2)]:JSON.stringify({g:v.g,r:v.r,q:v.q.id,ga:g,po}).slice(0,1000)})};
 const ronda=(r,q)=>{const du=pareja();if(du.includes(null)||!q)return null;return pon({e:'duelo',f:'llama',r,mu:Q.vale(S,r),q:{id:q.id,t:q.t},ab:Array(q.r.length).fill(0),du,di:v.di.map(z=>z+1),d1:null,bz:null,tu:null,pe:null,st:0,ga:null,po:0,u:usa([q.id])})};
 const gana=(k,n)=>pon({f:'gana',tu:k,bz:null,...n});
 if(k==='empieza'&&['','fin'].includes(v.e)){if(F.some(L=>!L.length))return null;return{...pon({e:'fam',f:'',r:0,g:codigo(8),pts:[0,0],di:[0,0],u:v.u.length?v.u:LS.get('vistos')||[],ab:[],q:null,du:[],pe:null,tu:null,ra:null,ps:null,qs:null,ga:null})}}
 if(k==='ronda'&&(v.e==='fam'||v.e==='cobra'&&Q.luego(S,v)==='ronda'))return ronda(v.r+1,d.q);
 if(k==='otra'&&v.e==='duelo'&&['llama','lee'].includes(v.f)&&d.q)return pon({f:v.f,q:{id:d.q.id,t:d.q.t},ab:Array(d.q.r.length).fill(0),u:usa([d.q.id])});
 if(k==='lee'&&v.e==='duelo'&&v.f==='llama')return pon({f:'lee'});
 if(k==='toca'&&v.e==='duelo'&&v.f==='lee')return pon({f:'resp',bz:d.k,ul:{t:'toca',k:d.k}});
 if(k==='si'&&R[d.i]&&!v.ab[d.i]){const ul={t:'si',i:d.i,p:d.p},ab=abre(d.i);
  if(v.e==='duelo'&&v.f==='resp'){if(!v.d1&&d.i>0)return pon({ab,d1:{k:v.bz,i:d.i},bz:1-v.bz,ul});return gana(v.d1&&v.d1.i>=0&&v.d1.i<d.i?v.d1.k:v.bz,{ab,ul})}
  if(v.e==='juega')return ab.every(Boolean)?cobra(ab,v.tu,{ul:{...ul,todo:1}}):pon({ab,pe:Q.sig(F[v.tu],v.pe),ul});
  if(v.e==='robo')return cobra(ab,v.tu,{ul:{...ul,robo:1}})}
 if(k==='no'){const ul={t:'no',p:d.p,s:String(d.s||'').slice(0,40)};
  if(v.e==='duelo'&&v.f==='resp'){if(!v.d1)return pon({d1:{k:v.bz,i:-1},bz:1-v.bz,ul});if(v.d1.i>=0)return gana(v.d1.k,{ul});
   /* Ninguno de los dos le atinó: pasa la siguiente pareja y siguen alternando las familias */
   return pon({du:pareja(),di:v.di.map(z=>z+1),d1:null,bz:1-v.bz,ul:{...ul,otros:1}})}
  if(v.e==='juega'){const st=v.st+1;return st<3?pon({st,pe:Q.sig(F[v.tu],v.pe),ul:{...ul,n:st}}):pon({e:'robo',st,tu:1-v.tu,pe:null,ul:{...ul,n:3}})}
  if(v.e==='robo')return cobra(v.ab,1-v.tu,{ul:{...ul,robo:0}})}
 if(k==='jp'&&v.e==='duelo'&&v.f==='gana'){const g=d.pasa?1-v.tu:v.tu;return pon({e:'juega',f:'',tu:g,pe:Q.sig(F[g],v.du[g]),st:0,ul:{t:'jp',pasa:d.pasa?1:0}})}
 if(k==='turno'&&v.e==='juega'&&F[v.tu].some(z=>z.p===d.p))return pon({pe:d.p});
 /* ---- Dinero Rápido: ps, los dos que juegan; ra, lo que contestó cada quien ([lo que dijo, puntos, número de respuesta]) ---- */
 if(k==='final'&&v.e==='cobra'&&Q.luego(S,v)==='final')return pon({e:'rap',f:'elige',tu:v.pts[0]>v.pts[1]?0:1,ab:[],q:null,du:[],ps:null,ra:null});
 if(k==='listos'&&v.e==='rap'&&v.f==='elige'&&d.ps?.length===2&&d.qs?.length===5)return pon({f:'l',ps:d.ps,vu:0,qs:d.qs.map(q=>({id:q.id,t:q.t})),ra:[Array(5).fill(0),Array(5).fill(0)],i:0,vi:0,vp:0,u:usa(d.qs.map(q=>q.id))});
 if(k==='corre'&&v.e==='rap'&&v.f==='l')return pon({f:'c',i:0,ini:Math.round(d.now+TMP.cuenta*1000),fin:Math.round(d.now+(TMP.cuenta+RELOJ[Q.cfg(S).tf][v.vu])*1000)});
 const sigue=ra=>{for(let j=1;j<=5;j++){const q=(v.i+j)%5;if(!ra[v.vu][q])return q}return-1};
 if(k==='ra'&&v.e==='rap'&&v.f==='c'){const ra=v.ra.map(L=>[...L]);ra[v.vu][v.i]=[String(d.s||'').slice(0,32),d.i>=0?d.pt:0,d.i];const q=sigue(ra);return q<0?pon({f:'v',ra,vi:0,vp:0}):pon({ra,i:q,ul:{t:'ra'}})}
 if(k==='paso'&&v.e==='rap'&&v.f==='c'){const q=sigue(v.ra);return pon({i:q<0?v.i:q,ul:{t:'paso'}})}
 if(k==='repite'&&v.e==='rap'&&v.f==='c')return pon({ul:{t:'rep'}});
 if(k==='tiempo'&&v.e==='rap'&&v.f==='c')return pon({f:'v',vi:0,vp:0});
 if(k==='corrige'&&v.e==='rap'&&(v.f==='v'&&d.q>=v.vp||v.f==='c'&&v.ra[v.vu][d.q])){const ra=v.ra.map(L=>[...L]);ra[v.vu][d.q]=[String(d.s||'').slice(0,32),d.pt,d.i];return pon({ra,ul:{t:'corr'}})}
 /* Se enseña en dos pasos: primero lo que dijo (ver) y después cuánto vale (pun). d.s: lo que escribió quien dirige cuando dijeron otra cosa */
 const anota=q=>{const ra=v.ra.map(L=>[...L]),r=ra[v.vu][q];if(r&&r[2]===-1&&d.s)ra[v.vu][q]=[String(d.s).slice(0,32),0,-1];return ra};
 if(k==='ver'&&v.e==='rap'&&v.f==='v'&&v.vi<5&&v.vi===v.vp)return pon({ra:anota(v.vi),vi:v.vi+1,ul:{t:'ver'}});
 if(k==='pun'&&v.e==='rap'&&v.f==='v'&&v.vi===v.vp+1)return pon({ra:anota(v.vp),vp:v.vp+1,ul:{t:'pun'}});
 if(k==='segundo'&&v.e==='rap'&&v.f==='v'&&v.vp===5&&v.vu===0&&Q.total(v)<META)return pon({f:'l',vu:1,i:0,vi:0,vp:0});
 if(k==='fin'&&(v.e==='rap'&&v.f==='v'&&v.vp===5||v.e==='cobra'||d.ya))return v.e&&v.e!=='fin'?pon({e:'fin',f:'',ga:v.pts[0]===v.pts[1]?null:v.pts[0]>v.pts[1]?0:1,tot:v.e==='rap'?Q.total(v):null,pe:null,du:[],q:null,ab:[]}):null;
 if(k==='cero')return{'juego/x':x+1,'juego/t':TS,'juego/s':JSON.stringify({e:'',u:v.u}),resp:null};
 /* Deshacer: vuelve a poner el estado anterior, que guarda el aparato de quien dirige */
 if(k==='deshaz'&&d.s){const z=JSON.parse(d.s);z.des=1;z.ul=null;return{'juego/x':x+1,'juego/t':TS,'juego/s':JSON.stringify(z),resp:null}}
 return null};

const guarda=(caja,pre)=>({get(k,d=null){try{const v=caja().getItem(pre+k);return v===null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{v===null?caja().removeItem(pre+k):caja().setItem(pre+k,JSON.stringify(v))}catch(e){}}});
const LS=guarda(()=>localStorage,'mexdij-'),SS=guarda(()=>sessionStorage,'mexdij-');

/* Base de datos (Firebase Realtime Database). Se entra sin cuenta: cada aparato recibe su propia clave anónima */
async function abreBase(conf){
 const v='https://www.gstatic.com/firebasejs/12.7.0/',[A,U,D]=await Promise.all([import(v+'firebase-app.js'),import(v+'firebase-auth.js'),import(v+'firebase-database.js')]);
 const app=A.initializeApp(conf,window.OTRO),au=U.getAuth(app),db=D.getDatabase(app),r=j=>D.ref(db,'juegos/'+j);let off=0,net=false,deja=null,vez=0;
 D.onValue(D.ref(db,'.info/serverTimeOffset'),s=>off=s.val()||0);D.onValue(D.ref(db,'.info/connected'),s=>net=!!s.val());
 await au.authStateReady();if(!au.currentUser)await U.signInAnonymously(au);
 return{uid:()=>au.currentUser?.uid,now:()=>Date.now()+off,online:()=>net,
  /* Sigue un juego en vivo. cb recibe null si no existe, ya se borró o venció. Un rechazo suelto al reconectarse no cuenta: se vuelve a preguntar */
  sigue(j,cb){const yo=++vez;let mal=0;deja?.();deja=null;if(!j)return;const oye=()=>{if(yo!==vez)return;deja=D.onValue(r(j),s=>{if(yo!==vez)return;mal=0;cb(s.val())},e=>{if(yo!==vez)return;const p=/permission/i.test(e?.code||e?.message||'');if(p&&++mal===3)cb(null);setTimeout(oye,!p?2500:mal<3?900:15000)})};oye()},
  async lee(j){try{return(await D.get(r(j))).val()}catch(e){if(/permission/i.test(e?.code||e?.message||''))return null;throw e}},
  update:(j,u)=>D.update(r(j),u),crea:(j,x)=>D.set(r(j),x),borra:j=>D.set(r(j),null)};
}
/* Quien quiere dirigir desde su celular da la clave que enseña la tele. La tele la revisa y le pasa el control: nadie más puede tomarlo */
const pideLlave=(db,j,c)=>db.update(j,{['gente/'+db.uid()]:{n:'#'+c,u:db.uid(),t:TS}});
const revisaLlaves=(S,yo,clave)=>{if(!S||S.org!==yo||S.tv!==yo)return null;const L=Q.llaves(S);if(!L.length)return null;const u={},ok=L.filter(x=>x.c===clave).sort((a,b)=>a.t-b.t)[0];for(const x of L)u['gente/'+x.p]=null;if(ok){u.org=ok.p;u.pres=null;u['cfg/s']=ajuste(S,{aqui:ok.p===yo?1:0})}return{u,ok:!!ok,mal:ok?0:L.length}};
/* Los ajustes se guardan juntos en un texto: cambia uno sin tocar los demás */
const ajuste=(S,n)=>{let c={};try{c=JSON.parse(S?.cfg?.s||'{}')||{}}catch(e){}return JSON.stringify({...c,...n})};
/* Hace un juego nuevo con un código que nadie esté usando */
async function juegoNuevo(db,quien){let mal;for(let i=0;i<6;i++){const j=codigo();try{if(await db.lee(j))continue;await db.crea(j,{t:TS,...quien});return j}catch(e){mal=e}}throw mal||Error('sin código')}
/* Dibujo de un código QR como un solo trazo. Se pide en cada cuadro, así que los últimos se guardan hechos */
const QRS=new Map();
function trazoQR(texto){const ya=QRS.get(texto);if(ya)return ya;const q=qrcode(0,'M');q.addData(texto);q.make();const n=q.getModuleCount();let d='';for(let y=0;y<n;y++)for(let i=0;i<n;i++)if(q.isDark(y,i)){let w=1;while(i+w<n&&q.isDark(y,i+w))w++;d+=`M${i} ${y}h${w}v1h-${w}z`;i+=w}if(QRS.size>7)QRS.clear();const z={n,d};QRS.set(texto,z);return z}
const svgQR=(q,t)=>`<svg viewBox="-3 -3 ${q.n+6} ${q.n+6}" role="img" aria-label="${t}" shape-rendering="crispEdges"><rect x="-3" y="-3" width="${q.n+6}" height="${q.n+6}" fill="#fff"/><path fill="#1d1456" d="${q.d}"/></svg>`;
const LIGA=j=>new URL('./',location.href).href+'#'+j;
const monito=(a,c='')=>`<i class="mono ${c}" style="background-position:${a%10/9*100}% ${(a/10|0)/9*100}%"></i>`;
if(typeof module!=='undefined')module.exports={Q,W,TMP,RELOJ,META,azar,revuelve,suerte,entiende,escogeP,revisaLlaves,claves};
