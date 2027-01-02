/* El celular. Hay dos maneras de entrar: jugar, o dirigir (quien organiza y presenta). Quien dirige puede pasarle el control a alguien más */
{
const VER=window.VERF=(document.currentScript.src.match(/v=(\d+)/)||[])[1];
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const set=(e,h)=>{if(e&&e._h!==h){e._h=h;e.innerHTML=h}},cl=(e,c)=>{if(e&&e.className!==c)e.className=c};
/* No repinta un bloque mientras alguien escribe en él */
const setF=(e,h)=>{const a=document.activeElement;if(e&&!(a&&/INPUT|SELECT/.test(a.tagName)&&e.contains(a)))set(e,h)};
const junta=(s,n=LARGO)=>String(s||'').replace(/[\u0000-\u001f<>#]/g,'').replace(/\s+/g,' ').trim().slice(0,n).trim(),igual=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
/* S: el juego en vivo (undefined mientras llega, null si no existe o ya terminó). rol: 'org' o 'part' */
let db=null,S,J='',rol='',paso='',hojaK='',conf='',confT=0,ocup=false,msg='',bNom=null,bCod='',bCla='',rolAntes='',ops='',autoX=0,autoT=0,tick=0,pend=false,antes={},fam=null,noms=null;
let mono=LS.get('mono',azar(100)),atrasL=[],par=[],corr=-1,envX=-1,ed=false,vfue='';
const app=$('app'),now=()=>db.now(),yo=()=>db?.uid(),soyOrg=()=>!!S?.org&&S.org===yo()&&!Q.sinDir(S),yoG=()=>{const g=S?.gente?.[yo()];return g&&g.n[0]!=='#'?g:undefined};
let avT=0;const aviso=(t,mal)=>{const a=$('aviso');a.textContent=t;a.className='on'+(mal?' mal':'');clearTimeout(avT);avT=setTimeout(()=>a.className=mal?'mal':'',3200)};
const vibra=p=>{try{navigator.vibrate?.(p)}catch(e){}};
const doit=async(u,ok)=>{try{await db.update(J,u);if(ok)aviso(ok);return true}catch(e){console.warn(e);aviso('No se pudo guardar. Intenta otra vez.',1);return false}};
const pide2=k=>{if(conf===k){conf='';return true}conf=k;clearTimeout(confT);confT=setTimeout(()=>{if(conf===k){conf='';pinta()}},4500);pinta();return false};
/* Las preguntas con sus respuestas solo se bajan en el aparato de quien dirige */
let pide=null;const preguntas=()=>window.PREGUNTAS||void(pide??=new Promise((a,b)=>{const s=document.createElement('script');s.src='preguntas.js?v='+VER;s.onload=a;s.onerror=b;document.head.append(s)}).then(()=>pinta(),()=>{pide=null}));
const busP=id=>window.PREGUNTAS?.find(q=>q.id===id);

/* ---- Entrar a un juego ---- */
const pon=j=>{J=j;S=undefined;antes={};rolAntes='';history.replaceState(null,'',location.pathname+(j?'#'+j:''));LS.set('j',j||null);if(!j){db.sigue('');return Promise.resolve(null)}return new Promise(r=>db.sigue(j,x=>{S=x;r(x);llega();revisa();pinta()}))};
const va=r=>{rol=r;SS.set('rol',r||null);LS.set('rol',r||null);conf='';msg='';paso='';scrollTo(0,0);pinta()};
const sale=(m='')=>{rol='';SS.set('rol',null);LS.set('rol',null);paso='';conf='';hoja('');msg=m;pinta()};
const falla=t=>{msg=t;pinta();return false};
/* Primero el código; si ya se trae (por el QR), va directo al nombre */
async function busca(cod){const c=limpia(cod);if(c.length!==4)return falla('El código son 4 letras. Sale en la tele.');if(!await pon(c)){await pon('');return falla('No hay un juego con ese código. Revísalo en la tele.')}msg='';bCod='';return true}
async function entra(nombre){
 const n=junta(nombre);if(!n)return falla('Escribe tu nombre.');if(!S)return falla('Ese juego ya terminó.');
 const ya=yoG();if(!ya&&S.cfg?.cer)return falla('La entrada está cerrada. Pídele a quien dirige que la abra.');
 if(Q.gente(S).some(x=>x.p!==yo()&&igual(x.n)===igual(n)))return falla(`Ya hay alguien que se llama ${n}. Agrega tu apellido o tu apodo.`);
 const g='gente/'+yo();LS.set('nom',n);bNom=null;if(await doit(ya?{[g+'/n']:n,[g+'/a']:mono,[g+'/e']:fam??ya.e??Q.menor(S)}:{[g]:{n,a:mono,u:yo(),t:TS,e:fam??Q.menor(S)}}))va('part')}
/* Dirigir: la tele enseña una clave y es la única que puede entregar el control */
async function dirige(cod,cla){
 if(cod!==undefined&&(!J||limpia(cod)!==J||!S)&&!await busca(cod))return false;if(!S)return falla('Ese juego ya terminó.');
 if(soyOrg())return va('org');if(!Q.sinDir(S))return falla('Alguien ya está dirigiendo este juego. Para cambiar, toca «Cambiar quién dirige» en la computadora de la tele.');
 const c=String(cla||'').replace(/\D/g,'');if(c.length!==4)return falla('La clave son 4 números. Sale en la tele, junto al código.');
 try{await pideLlave(db,J,c)}catch(e){console.warn(e);return falla('No se pudo. Revisa tu internet e intenta otra vez.')}
 const k=yo();for(let i=0;i<60;i++){await new Promise(r=>setTimeout(r,120));if(soyOrg()){bCla='';vibra([80,50,140]);return va('org')}if(!S?.gente?.[k]&&i>3)return falla('Esa clave no es. Mira la que sale ahorita en la tele.')}
 try{await db.update(J,{['gente/'+k]:null})}catch(e){}return falla('La tele no contestó. Revisa que la página de la tele siga abierta.')}
async function hazJuego(){if(await pon(await juegoNuevo(db,{org:yo()})))va('org')}
/* Avisos cuando algo cambia para mí */
function llega(){
 const a=antes,b={org:soyOrg(),pres:S?S.pres===yo():false,dentro:!!yoG()};antes=b;if(!S){if(rol){rolAntes=rol;rol='';SS.set('rol',null);LS.set('rol',null);paso='';msg='';if(hojaK)hoja('')}return}if(!rol&&rolAntes&&(rolAntes==='org'?soyOrg():yoG())){const r=rolAntes;rolAntes='';va(r)}if(a.org===undefined)return;
 if(rol==='part'&&b.pres&&!a.pres){aviso('¡Ahora diriges tú!');vibra([120,60,200])}
 if(a.pres&&!b.pres&&rol==='part'&&b.dentro)aviso('Ya no diriges. Ahora juegas');
 if(rol==='org'&&a.org&&!b.org)sale('Ahora dirige alguien más.');
 if(rol==='part'&&a.dentro&&!b.dentro)sale('Te quitaron de la lista. Si quieres jugar, vuelve a entrar.')}

/* ---- Pantallas ---- */
const cual=()=>!db||J&&S===undefined?'carga':!rol||!S||rol==='org'&&!soyOrg()||rol==='part'&&!yoG()?'entrada':'juego';
const mando=()=>{const P=Q.pres(S);return P?P===yo():soyOrg()};
let vista='';
function pinta(){
 if(tick&&Date.now()-tick<1500){pend=true;return}pend=false;
 const w=cual(),k=w+(w==='entrada'?paso+(J&&S?1:0):'');if(k!==vista){vista=k;app._h=null;app.innerHTML='';conf='';scrollTo(0,0)}
 document.body.classList.toggle('dirige',w==='juego'&&mando());V[w]();if(hojaK)hoja(hojaK)}
const LOGO=`<h1 class="logo"><img src="foro/logo.webp?v=${VER}" alt="100 mexicanos dijeron" width="1100" height="350"></h1>`,FOCOS_=`<i class="focos" aria-hidden="true">${Array.from({length:11},(_,i)=>`<u style="--i:${i}"></u>`).join('')}</i>`;
const cab=()=>{const A=mando();return`<header class="cab"><img src="foro/icono.png?v=${VER}" alt=""><p>${A?'Tú diriges':rol==='org'?'Ves la partida':esc(yoG()?.n)}<small>Juego ${J}</small></p><button data-hoja="menu">Menú</button></header>`};
const TONO=['#e8175d','#ffb515','#0fb9b4','#7a45f0','#ff6b1a','#2f7bff','#5cc42e','#ff7ac2','#f4ead2','#8fd6f7'];
/* A quien no trae celular le toca un personaje que nadie más tenga, mientras alcancen */
const otroMono=()=>{const g=Q.gente(S).map(q=>q.a|0),m=(f,x)=>g.filter(q=>f(q)===x).length,menos=f=>{const c=[...Array(10).keys()].map(x=>[m(f,x),azar(1000),x]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);return c[0][2]};return menos(q=>q/10|0)*10+menos(q=>q%10)};
const escoge=()=>`<div class="escoge"><button type="button" data-ac="mono" data-d="-1" aria-label="Personaje anterior">‹</button>${monito(mono,'gd')}<button type="button" data-ac="mono" data-d="1" aria-label="Personaje siguiente">›</button></div><div class="tonos" role="group" aria-label="Color de la playera">${TONO.map((c,i)=>`<button type="button" data-ac="tono" data-c="${i}" style="--c:${c}" aria-label="Color ${i+1}" aria-pressed="${(mono/10|0)===i}"></button>`).join('')}</div>`;
const LTELE=()=>new URL('tele.html',location.href.split('#')[0]).href.split('?')[0];
const V={
 carga(){set(app,`<div class="ini">${LOGO}<p class="cen tip">Conectando…</p></div>`)},
 entrada(){
  const error=`<p class="mal" role="alert">${esc(msg)}</p>`,vivo=!!(J&&S),nom=esc(bNom??(yoG()?.n||LS.get('nom',''))),fin=J&&S===null&&!msg?'<p class="mal">Ese juego ya terminó. Pide el código del nuevo.</p>':'';
  const cod=`<label for="cod">Código que sale en la tele</label><input id="cod" class="cod4" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCD" value="${esc(vivo&&paso==='org'?J:bCod)}">`,atras='<button class="lig" data-ac="atras">Regresar</button>';
  if(paso==='org')return setF(app,`<div class="ini">${LOGO}<h2 class="cen">Dirigir la partida</h2><ol class="pas"><li><span>En la computadora de la tele abre <b>${LTELE().replace(/^https?:\/\//,'')}</b> y toca <b>Empezar</b>.</span></li><li><span>Escanea el QR que sale ahí, o copia aquí el código y la clave.</span></li></ol><form data-f="org"><div class="dos2"><div><label for="cod">Código</label><input id="cod" class="cod4" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCD" value="${esc(vivo?J:bCod)}"></div><div><label for="cla">Clave</label><input id="cla" class="cod4" maxlength="4" inputmode="numeric" autocomplete="off" placeholder="0000" value="${esc(bCla)}"></div></div><button class="xl">Tomar el control</button></form>${error}<button class="lig" data-ac="nuevo">Hacer el juego sin la tele</button>${atras}</div>`);
  if(paso==='cod')return setF(app,`<div class="ini">${LOGO}<form data-f="cod">${cod}<button class="xl">Seguir</button></form>${error}${atras}</div>`);
  if(vivo){const r=soyOrg()?'<button class="xl" data-ac="sigue" data-r="org">Seguir dirigiendo</button>':'';
   return setF(app,`<div class="ini">${LOGO}${r}<form data-f="part">${escoge()}<label for="nom">¿Cómo te llamas?</label><input id="nom" maxlength="${LARGO}" autocomplete="off" placeholder="Tu nombre" value="${nom}"><div class="fams" role="group" aria-label="Tu familia">${Q.cfg(S).n.map((n,k)=>`<button type="button" class="t${k}" data-ac="fam" data-k="${k}" aria-pressed="${(fam??yoG()?.e??Q.menor(S))===k}">${esc(n)}</button>`).join('')}</div><button class="xl${r?' sec':''}">¡Entrar a jugar!</button></form>${error}<p class="cen tip">Juego <b>${J}</b> · <button class="lig" data-ac="otroj">No es este</button>${Q.sinDir(S)?' · <button class="lig" data-ac="org">Yo dirijo</button>':''}</p></div>`)}
  /* Menú principal: dos caminos y nada más */
  setF(app,`<div class="ini">${FOCOS_}${LOGO}${msg?error:fin}<nav class="mpal"><button data-ac="cod"><b>Jugar</b><span>Entra con el código que sale en la tele</span></button><button class="sec" data-ac="org"><b>Dirigir</b><span>Lees las preguntas y ves las respuestas</span></button></nav><button class="lig" data-hoja="reglas">¿Cómo se juega?</button></div>`)},
 juego(){partida()},
};

/* ---- La partida ---- */
/* En qué parte van, y cómo va el marcador */
const camino=(v,c)=>{const R=Math.max(RONDAS[c.r].length,v.r||0),L=[];for(let i=1;i<=R;i++)L.push(['x'+Q.vale(S,i),i<v.r||v.e==='rap'?'ya':i===v.r?'va':'']);L.push(['Final',v.e==='rap'?'va':'']);return`<ol class="cam" aria-label="Cómo va la partida">${L.map(([t,k])=>`<li class="${k}${t==='Final'?' g':''}">${t}</li>`).join('')}</ol>`};
const marcador=(v,c)=>`<div class="mar">${[0,1].map(k=>`<div class="t${k}${(v.e==='juega'||v.e==='robo')&&v.tu===k||v.e==='duelo'&&(v.f==='resp'&&v.bz===k||v.f==='gana'&&v.tu===k)?' on':''}"><span>${esc(c.n[k])}</span><b>${v.pts[k]}</b></div>`).join('')}</div>`;
const equis=n=>`<p class="eq" aria-label="${n} errores">${[1,2,3].map(i=>`<i class="${i<=n?'on':''}">✕</i>`).join('')}</p>`;
/* El tablero en chiquito, con lo que ya se destapó. Se ve igual que en la tele */
const tablita=(v,d,corta)=>v.q&&v.f!=='llama'?`<section class="tb${corta?' corta':''}"><h2>${esc(v.q.t)}</h2><ol>${v.ab.map((a,i)=>{const ve=a&&!(v.ul?.t==='si'&&v.ul.i===i&&d<TMP.abre+TMP.letras)&&!(a[2]&&d<Q.faltan(v));return corta&&!ve?'':`<li class="${ve?a[2]?'re':'ab':''}">${ve?`<span>${esc(a[0])}</span><b>${a[1]}</b>`:`<i>${i+1}</i>`}</li>`}).join('')}</ol></section>`:'';
function partida(){
 const v=Q.j(S),A=mando(),e=v.e,x=v.x,P=Q.pres(S),d=v.des?99:v.t?Math.max(0,(now()-v.t)/1000):99,Y=yo(),c0=Q.cfg(S),F=Q.fams(S),N=p=>esc(Q.nom(S,v,p)),fn=k=>esc(c0.n[k]),mo=(p,c='')=>monito(Q.mono(S,v,p),c),pi=Q.pide(S,v),yoF=F.findIndex(L=>L.some(z=>z.p===Y));
 const modo=A?'A':'P';if(!$('ju')||$('ju').dataset.m!==modo){app.innerHTML=`<div id="ju-c"></div><div id="ju" data-m="${modo}">${(A?['r','g','x','s','e','a','o']:['r','x','t','a','o']).map(k=>`<div id="ju-${k}"${k==='a'?' class="acc"':''}></div>`).join('')}</div>`;envX=-1}
 set($('ju-c'),cab());cl($('ju-c').firstChild,'cab'+(A||yoF<0?'':' t'+yoF));
 const B=(k,tx,c='',no)=>{const id=k+'~'+x;return`<button class="${c}" data-v="${id}" ${no||ocup?'disabled':''}>${conf===id?'¿Seguro? Toca otra vez':tx}</button>`};
 let c='',t='',a='',o='',g='',s='';const dicho=Q.dijo(S,v)[0],seg=v.f==='c'?Math.max(0,Math.ceil((v.fin-Math.max(now(),v.ini))/1000)):0,ini=v.f==='c'&&now()<v.ini;
 set($('ju-r'),e&&e!=='fin'&&!(A&&e==='rap'&&v.f!=='elige')?camino(v,c0)+marcador(v,c0):'');
 if(A){ /* ---------- Quien dirige: la pregunta, las respuestas y un solo botón grande ---------- */
  const listas=preguntas(),q=v.q&&busP(v.q.id),di=(...L)=>g=`<section class="chu"><p class="chu-t">Di en voz alta</p>${L.map(z=>`<p>${z}</p>`).join('')}</section>`;
  const cambia=B('otra','Cambiar esta pregunta','lig');
  if(!e){const n=F[0].length+F[1].length;
   c=`<section class="caja"><div class="inv">${svgQR(trazoQR(LIGA(J)),'Código para entrar al juego')}<div><p>Que escaneen este código o escriban</p><b class="cd">${J}</b><button class="sec" data-ac="comparte">Compartir la liga</button></div></div></section>
   <div class="dosf">${F.map((L,k)=>`<section class="fa t${k}"><button class="fn" data-hoja="nombres"><b>${fn(k)}</b><small>Cambiar nombre</small></button>${L.map(z=>`<button class="per2" data-ac="cambiaf" data-p="${z.p}" data-k="${1-k}">${monito(z.a)}<span>${esc(z.n)}</span><i>${k?'‹':'›'}</i></button>`).join('')||'<p>Todavía nadie</p>'}</section>`).join('')}</div>
   ${n?'<p class="tip cen">Toca a alguien para pasarlo a la otra familia.</p>':''}<div class="dos2"><button class="sec" data-hoja="gente">Agregar sin celular</button><button class="sec" data-ac="reparte" ${n<2?'disabled':''}>Repartir al azar</button></div>
   <section class="caja"><h2>Tamaño de la partida</h2><div class="esc dos">${[[3,'Corta','3 rondas y final'],[5,'Completa','5 rondas y final']].map(([n,z,w])=>`<button class="${c0.r===n?'on':''}" data-ac="aj" data-n='{"r":${n}}' aria-pressed="${c0.r===n}">${z}<small>${w}</small></button>`).join('')}</div><h2>Reloj del Dinero Rápido</h2><div class="esc tr">${[['r','20 y 25','rápido'],['n','30 y 35','normal'],['c','45 y 50','con calma']].map(([n,z,w])=>`<button class="${c0.tf===n?'on':''}" data-ac="aj" data-n='{"tf":"${n}"}' aria-pressed="${c0.tf===n}">${z}<small>${w}</small></button>`).join('')}</div></section>`;
   a=F[0].length&&F[1].length?B('empieza','Empezar la partida','xl'):`<button class="xl" disabled>${n?'Falta alguien en '+fn(F[0].length?1:0):'Falta que entren'}</button>`}
  if(e==='fam'){di(`¡Bienvenidos! Hoy juegan <b>${fn(0)}</b> contra <b>${fn(1)}</b>.`,'Tienen que adivinar qué respondería la mayoría. Mientras más gente lo diría, más puntos vale.');a=listas?B('ronda','Llamar al primer duelo','xl',d<1):''}
  /* El tablero de quien dirige: ve todas las respuestas y toca la que hayan dicho */
  const juzga=()=>{if(!q)return;const es=dicho&&typeof dicho.v==='string'?dicho:null,i=es?entiende(es.v,q.r):-1,ya=i>=0&&v.ab[i],no=d<(v.ul?.t==='si'?TMP.abre+TMP.letras:.9)||ocup;
   s=`<section class="jz"><h2>${esc(q.t)}</h2><div>${q.r.map((r,k)=>`<button data-si="${k}" class="${v.ab[k]?'ab':i===k?'su':''}" ${v.ab[k]||no?'disabled':''}><i>${k+1}</i><span>${esc(r[0])}</span><b>${r[1]}</b></button>`).join('')}</div></section>`;
   if(es){c+=`<p class="dijo"><small>${N(es.p)} escribió</small><b>${esc(es.v)}</b></p>`;a=i>=0&&!ya?B('si.'+i,`Sí está: ${esc(q.r[i][0])}`,'xl ver',no)+B('no','No está','roj',no):B('no',ya?'Ya salió: es error':'No está: es error','xl roj',no);if(i<0||ya)c+='<p class="tip cen">Si sí está, toca la respuesta en la lista.</p>'}
   else a=B('no','No está','xl roj',no)};
  if(e==='duelo'){const[p0,p1]=v.du,tit=v.r>RONDAS[c0.r].length?'Desempate':'Ronda '+v.r;
   if(v.f==='llama'){di(`${tit}${v.mu>1?`, <b>puntos ${v.mu===2?'dobles':'triples'}</b>`:''}. ¡Al duelo, <b>${N(p0)}</b> y <b>${N(p1)}</b>!`);if(q)s=`<section class="jz solo"><h2>${esc(q.t)}</h2><p class="tip">Solo tú la ves. En la tele sale cuando toques el botón.</p></section>`;a=B('lee','Enseñar la pregunta','xl',d<1.2);o=cambia}
   if(v.f==='lee'){di(esc(v.q.t)+'.');c=`<p class="tip cen">Contesta quien toque primero su botón. Si no traen celular, dilo tú:</p><div class="dos2">${v.du.map((p,k)=>B('toca.'+k,'Tocó '+N(p),'t'+k)).join('')}</div>`;a='<button class="xl" disabled>Esperando el botón…</button>';o=cambia}
   if(v.f==='resp'){c=`<p class="dice cen">Contesta <b>${N(v.du[v.bz])}</b></p>${v.d1?`<p class="tip cen">${v.d1.i>=0?`Tiene que decir una mejor que la ${v.d1.i+1} para ganar.`:'La otra persona falló. Con cualquiera que esté, gana.'}</p>`:'<p class="tip cen">Si dice la número 1, gana el duelo.</p>'}`;juzga()}
   if(v.f==='gana'){di(`¡Ganó <b>${N(v.du[v.tu])}</b>! ¿Juegan o pasan?`);if(dicho&&typeof dicho.v==='string'&&'jp'.includes(dicho.v))c=`<p class="dice cen"><b>${N(dicho.p)}</b> dice: ${dicho.v==='j'?'¡jugamos!':'pasamos'}</p>`;const no=d<1.2;a=`<div class="dos2">${B('jp.j','Juegan','xl'+(dicho?.v==='p'?' sec':''),no)}${B('jp.p','Pasan','xl'+(dicho?.v==='p'?'':' sec'),no)}</div>`}}
  if(e==='juega'){c=equis(v.st)+`<p class="dice cen">Contesta <b>${v.pe?N(v.pe):fn(v.tu)}</b></p>`;juzga()}
  if(e==='robo'){c=`<p class="dice cen">A robar ${Q.pozo(v)*v.mu} puntos: <b>${fn(v.tu)}</b></p><p class="tip cen">Que se pongan de acuerdo. Solo tienen una respuesta.</p>`;juzga()}
  if(e==='cobra'){const fin=Q.faltan(v)+TMP.resto*v.ab.filter(z=>z[2]).length,l=Q.luego(S,v);c=`<p class="turno t${v.ga}"><small>${v.ul?.robo===1?'¡Robaron!':'La ronda es para'}</small><b>${fn(v.ga)}</b><small>+${v.po} puntos</small></p>`+tablita(v,d);a=d<Math.min(fin,7.5)?'<button class="xl" disabled>Enseñando las que faltaron…</button>':l==='final'?B('final','Ir al Dinero Rápido','xl'):B('ronda',v.r>=RONDAS[c0.r].length?'Van empatados: jugar desempate':'Siguiente duelo','xl');if(l==='final')o=B('fin','Terminar sin Dinero Rápido','lig')}
  if(e==='rap'){const L=F[v.tu];
   if(v.f==='elige'){par=par.filter(p=>L.some(z=>z.p===p));const n=Math.min(2,L.length);di(`<b>${fn(v.tu)}</b>, escojan a dos personas para el Dinero Rápido.`);c=`<section class="caja"><h2>¿Quiénes pasan? <small>${par.length} de ${n}</small></h2><div class="quienes">${L.map(z=>`<button data-ac="par" data-p="${z.p}" class="${par.includes(z.p)?'on':''}" aria-pressed="${par.includes(z.p)}">${monito(z.a)}<span>${esc(z.n)}${par[0]===z.p&&n>1?' (1.º)':par[1]===z.p?' (2.º)':''}</span></button>`).join('')}</div>${L.length<2?'<p class="tip">Como es una sola persona, contesta las dos vueltas.</p>':''}</section>`;a=B('listos','Listos','xl',par.length<n)+(L.length>2?'<button class="sec" data-ac="parazar">Escoger al azar</button>':'')}
   else{const p=v.ps[v.vu],otro=v.ps[1-v.vu],T=RELOJ[c0.tf][v.vu];
    if(v.f==='l'){v.vu?di(`<b>${N(p)}</b>, son las mismas cinco preguntas en ${T} segundos.`,'Si dices una que ya se dijo, te pido otra.'):di(`<b>${N(p)}</b>, te hago cinco preguntas y tienes ${T} segundos.`,otro!==p?`<b>${N(otro)}</b>, voltéate y tápate los oídos.`:'Si no sabes, di «paso».');a=B('corre','Empezar el reloj','xl',d<1)}
    if(v.f==='c'){const q=busP(v.qs[v.i].id),ya=v.vu?v.ra[0][v.i]?.[2]??-1:-1,ant=v.vu&&ya<0&&v.ra[0][v.i]?.[0];s=`<section class="jz rapi"><p class="crono${seg<=5?' ya':''}">${ini?'¿Listos?':seg}</p><h2><small>${v.i+1} de 5</small>${esc(q?.t)}</h2><div>${(q?.r||[]).map((r,k)=>`<button data-ra="${k}" class="${ya===k?'ab':''}" ${ini?'disabled':''}><span>${esc(r[0])}</span><b>${ya===k?'ya la dijeron':r[1]}</b></button>`).join('')}</div>${ant?`<p class="tip">Antes ya dijeron: <b>${esc(ant)}</b></p>`:''}</section>`;a=`<div class="dos2"><button class="roj" data-ra="-1" ${ini?'disabled':''}>Otra respuesta</button><button class="sec" data-paso="1" ${ini?'disabled':''}>Paso</button></div>`}
    if(v.f==='v'){const R=v.ra[v.vu];c=`<section class="caja"><h2>Lo que dijo ${N(p)}</h2><ul class="res5">${R.map((r,i)=>{const q=busP(v.qs[i].id),ab=i<v.vp,ve=i<v.vi;return`<li class="${ab?'ab':ve?'ve':''}"><button data-ac="corr" data-i="${i}" ${ab?'disabled':''}><small>${esc(v.qs[i].t)}</small><span>${r?esc(r[0]||borra_(v,i)||'Otra respuesta'):'Sin respuesta'}</span><b>${r?r[1]:0}</b></button>${corr===i&&!ab?`<div class="ops2">${(q?.r||[]).map((z,k)=>v.vu&&v.ra[0][i]?.[2]===k?'':`<button class="sec" data-corr="${i}.${k}">${esc(z[0])} · ${z[1]}</button>`).join('')}<button class="roj" data-corr="${i}.-1">Dijo otra cosa</button></div>`:''}</li>`}).join('')}</ul>${v.vp<5?'<p class="tip">Si algo se anotó mal, tócalo antes de revelar sus puntos.</p>':''}</section>`;
     const T2=Q.total(v),pend=falta_(v),sin=pend&&!borra_(v,v.vi);if(pend)di(`<b>${N(p)}</b>, ¿qué dijiste en la ${v.vi+1}?`);a=v.vi>v.vp?B('pun','Revelar los puntos','xl ver',d<TMP.letras+.1):v.vi<5?B('ver',sin?'Revelar sin escribirla':`Revelar la respuesta ${v.vi+1}`,'xl'+(sin?' sec':''),v.vi>0&&d<TMP.punto+.5):T2>=META||v.vu?B('fin',T2>=META?`¡Ganaron con ${T2}! Celebrar`:'Terminar la partida','xl',d<TMP.punto+1):B('segundo',otro!==p?`Que pase ${N(otro)}`:'Segunda vuelta','xl',d<TMP.punto+1);if(v.vp===5&&T2<META&&!v.vu)di(`Llevan ${T2} puntos. Faltan <b>${META-T2}</b>.`)}}}
  if(e==='fin'){c=`<p class="turno t${v.ga??0}"><small>${v.ga===null?'Terminó en':'Ganadores'}</small><b>${v.ga===null?'¡Empate!':fn(v.ga)}</b><small>${v.pts[0]} a ${v.pts[1]}${v.tot!==null&&v.tot!==undefined?` · Dinero Rápido: ${v.tot}`:''}</small></p>`;a=B('cero','Preparar otra partida','xl')}
  if(atrasL.length&&e&&!(e==='rap'&&v.f==='c'))o+=`<button class="lig" data-ac="deshaz">${conf==='deshaz'?'¿Seguro? Toca otra vez':'Deshacer lo último'}</button>`;
  set($('ju-s'),s);set($('ju-g'),g);escribe(v);
 }else{ /* ---------- Quien juega ---------- */
  const me=yoG(),toca=pi.L.includes(Y)&&rol==='part',mia=S?.resp?.[Y]?.x===x?S.resp[Y].v:undefined,tarda=v.ul?.t==='si'?d<TMP.abre+TMP.letras:v.ul?.t==='no'?d<1.3:false;
  if(rol==='org')c=`<p class="dice cen"><b>${N(P)}</b> está dirigiendo.</p>`,a=`<button class="sec" data-ac="retoma">${conf==='retoma'?'¿Seguro? Toca otra vez':'Volver a dirigir yo'}</button>`;
  if(!e&&rol==='part')c=`${monito(me?.a,'gd salta')}<p class="dice cen">¡Listo, <b>${esc(me?.n)}</b>!</p><p class="turno t${yoF}"><small>Juegas con</small><b>${fn(yoF)}</b></p><p class="tip cen">Mira la tele. Cuando te toque, aquí te sale el botón o dónde escribir.</p><div class="dos2"><button class="sec" data-ac="cambiaf" data-p="${Y}" data-k="${1-yoF}">Pasarme a la otra familia</button><button class="sec" data-hoja="mono">Cambiar mi personaje</button></div>`;
  if(e==='fam')c+=`<p class="turno t${yoF<0?0:yoF}"><small>¡Empezamos!</small><b>${yoF<0?'100 mexicanos dijeron':fn(yoF)}</b></p>`;
  if(e==='duelo'){const y=v.du.indexOf(Y);
   if(v.f==='llama')c+=y>=0?`<p class="turno t${y}"><small>¡Te toca el duelo!</small><b>Pasa al frente</b></p><p class="tip cen">En cuanto salga la pregunta, toca el botón antes que ${N(v.du[1-y])}.</p>`:`<div class="vsm"><p class="t0">${mo(v.du[0])}<b>${N(v.du[0])}</b></p><i>VS</i><p class="t1">${mo(v.du[1])}<b>${N(v.du[1])}</b></p></div>`;
   else c+=tablita(v,d,toca);
   if(v.f==='lee'&&toca)t=`<button class="yo t${y}" data-yo="1" ${mia!==undefined?'disabled':''}>${mia!==undefined?'¡Ya!':'¡YO!'}</button>`;
   if(v.f==='resp'&&!toca)c+=`<p class="dice cen">${y>=0?`Contesta <b>${N(v.du[v.bz])}</b>. Prepárate, puede que sigas.`:`Contesta <b>${N(v.du[v.bz])}</b>`}</p>`;
   if(v.f==='gana'){if(toca&&d>1)t=`<p class="dice cen">¡Ganaste el duelo! Pregúntale a tu familia:</p><div class="dos2">${['j','p'].map(k=>`<button class="xl${mia===k?'':' sec'}" data-jp="${k}">${k==='j'?'¡Jugamos!':'Pasamos'}</button>`).join('')}</div>`;else c+=`<p class="dice cen"><b>${fn(v.tu)}</b>, ¿juegan o pasan?</p>`}}
  if(e==='juega'||e==='robo'){c+=tablita(v,d,toca)+(e==='juega'?equis(v.st):'');if(!toca)c+=`<p class="dice cen">${e==='robo'?`Van a robar: <b>${fn(v.tu)}</b>`:`Contesta <b>${N(v.pe)}</b>`}</p>${e==='juega'&&yoF===1-v.tu?'<p class="tip cen">Vayan pensando. Si fallan tres veces, pueden robar.</p>':''}`}
  if(e==='cobra')c+=`<p class="turno t${v.ga}"><small>${v.ul?.robo===1?'¡Robaron!':'La ronda es para'}</small><b>${fn(v.ga)}</b><small>+${v.po} puntos</small></p>`+tablita(v,d);
  if(e==='rap'){if(v.f==='elige')c+=`<p class="turno t${v.tu}"><small>Van al Dinero Rápido</small><b>${fn(v.tu)}</b></p>`;
   else{const p=v.ps[v.vu],seg2=v.ps[1]===Y&&v.vu===0&&v.ps[0]!==Y;
    if(seg2)c+='<p class="turno ya"><small>Tú sigues</small><b>No veas la tele</b></p><p class="tip cen">Voltéate y tápate los oídos hasta que te llamen.</p>';
    else if(toca)c+=`<p class="crono${seg<=5?' ya':''}">${ini?'¿Listos?':seg}</p>${ini?'':`<p class="pre5"><small>${v.i+1} de 5</small>${esc(v.qs[v.i].t)}</p>`}${v.ul?.t==='rep'?'<p class="mal">¡Esa ya la dijeron! Di otra</p>':''}`;
    else c+=v.f==='l'?`<p class="turno t${v.tu}"><small>Contesta</small><b>${N(p)}</b></p>${p===Y?'<p class="tip cen">Puedes contestar en voz alta o escribir aquí.</p>':''}`:v.f==='c'?`<p class="crono">${ini?'':seg}</p><p class="dice cen">Contesta <b>${N(p)}</b></p>`:`<p class="turno t${v.tu}"><small>Llevan</small><b>${Q.van(v,d)}</b><small>de ${META} puntos</small></p>`}}
  if(e==='fin')c+=`<p class="turno t${v.ga??0}"><small>${v.ga===null?'Terminó en':v.ga===yoF?'¡Ganaron!':'Ganadores'}</small><b>${v.ga===null?'¡Empate!':fn(v.ga)}</b><small>${v.pts[0]} a ${v.pts[1]}</small></p>${me?monito(me.a,'gd'+(v.ga===yoF?' salta':'')):''}`;
  /* Dónde escribir. En el Dinero Rápido el campo no se cambia entre una pregunta y otra, para no perder el teclado */
  if(toca&&pi.k==='di'&&!tarda&&!ini){const rp=e==='rap';if(mia!==undefined&&!rp&&!ed)t=`<div class="tag ya"><small>Mandaste</small><b>${esc(mia)}</b></div><button class="sec" data-ac="edita">Cambiar</button>`;
   else t=`<form data-f="di" class="di">${rp?'':`<label for="rsp">${e==='robo'?'Pónganse de acuerdo: ¿cuál falta?':'¡Te toca! ¿Qué dirían los demás?'}</label>`}<div class="fila"><input id="rsp" maxlength="40" autocomplete="off" autocapitalize="sentences" enterkeyhint="send" placeholder="Tu respuesta"><button>Enviar</button></div>${rp?'<button type="button" class="sec" data-paso="1">Paso</button>':'<p class="tip cen">También puedes decirla en voz alta.</p>'}</form>`}
  const T=$('ju-t');if(T.contains(document.activeElement)&&!t.includes('id="rsp"'))document.activeElement.blur();if(!(T._h&&t.includes('id="rsp"')&&T._h===t))set(T,t);
  const k=v.g+x;if(vfue!==k&&toca&&!tarda&&!ini){vfue=k;ed=false;vibra(pi.k==='toca'?[60,40,60]:[140,70,140])}}
 set($('ju-x'),c);set($('ju-a'),a);set($('ju-o'),o);cl($('ju'),(A?'dir ':'')+'e-'+(e||'nada')+(e==='rap'?' f-'+v.f:'')+(t?' tec':''))}

/* Cuando en el Dinero Rápido dicen algo que no está, con el reloj corriendo solo se toca «Otra respuesta». Lo que dijo se escribe al revelar,
   y solo cuando le toca a esa respuesta. Lo escrito se guarda en este aparato y se manda al revelarla. El campo se conserva entre repintadas para no perder el teclado */
let bor=SS.get('bor')||{};const claveB=(v,i)=>v.g+v.vu+'-'+i,borra_=(v,i)=>junta(bor[claveB(v,i)],32);
const falta_=v=>{const r=v.e==='rap'&&v.f==='v'&&v.vi===v.vp&&v.vi<5&&v.ra[v.vu][v.vi];return!!r&&r[2]===-1&&(!r[0]||r[0]===borra_(v,v.vi))};
function escribe(v){
 const E=$('ju-e'),L=falta_(v)?[v.vi]:[],ids=L.map(i=>'es-'+claveB(v,i));
 for(const c of[...E.children])if(!ids.includes(c.id))c.remove();
 L.forEach((i,n)=>{let c=$(ids[n]);if(!c){c=document.createElement('form');c.id=ids[n];c.className='es';c.dataset.f='es';c.innerHTML=`<label for="ei${i}"><small>¿Qué dijo en la ${i+1}?</small>${esc(v.qs[i].t.replace(/^Menciona /,''))}</label><div class="fila"><input id="ei${i}" data-es="${claveB(v,i)}" maxlength="32" autocomplete="off" autocapitalize="sentences" enterkeyhint="go" placeholder="Escríbelo o díctalo" value="${esc(bor[claveB(v,i)]||'')}"><button>Revelar</button></div><div class="pa"></div>`;E.insertBefore(c,E.children[n]||null)}
  /* Si se parece a una de la lista, la ofrece */
  const t=borra_(v,i),R=busP(v.qs[i].id)?.r||[],k=t?entiende(t,R):-1,a=v.vu?v.ra[0][i]:0;
  set(c.lastChild,a&&t&&(k>=0&&k===a[2]||a[2]===-1&&a[0]&&llana(a[0])===llana(t))?`<p>Ojo: <b>${esc(a[0])}</b> ya la dijeron en la primera vuelta.</p>`:k>=0?`<button type="button" class="sec" data-corr="${i}.${k}">Se parece a ${esc(R[k][0])}. Darle ${R[k][1]} puntos</button>`:'')})}

/* ---- Hojas: menú, gente, tele, ayuda y personaje ---- */
const pasos=l=>`<ol class="pas">${l.map(x=>`<li><span>${x}</span></li>`).join('')}</ol>`;
const HO={
 reglas:()=>`<h2>Cómo se juega</h2>${pasos(['Son dos familias. Hay que adivinar qué respondería <b>la mayoría</b>, no lo que tú opinas.','<b>Duelo.</b> Pasa una persona de cada familia. Contesta quien toque primero su botón, y quien diga la mejor respuesta decide si su familia juega o pasa.','<b>El tablero.</b> La familia contesta por turnos. Cada respuesta destapada suma puntos. Con tres errores se acaba su turno.','<b>El robo.</b> La otra familia da una sola respuesta. Si está en el tablero, se lleva todos los puntos.','Las últimas rondas valen <b>doble</b> y <b>triple</b>.','<b>Dinero Rápido.</b> Dos personas de la familia ganadora contestan cinco preguntas contra reloj. Si juntan 200 puntos, ganan.'])}<p class="tip">Los puntos son estimados: dicen más o menos cuántos de cada cien contestarían eso. No salen de una encuesta real.</p>`,
 dirigir:()=>`<h2>Cómo se dirige</h2>${pasos(['Lee lo que sale en <b>Di en voz alta</b>. Las respuestas solo se ven en tu celular.','Cuando alguien conteste, <b>toca su respuesta</b> en la lista. Si no está, toca <b>No está</b>.','En el <b>Dinero Rápido</b>, si dicen algo que no está en la lista toca <b>Otra respuesta</b> y sigue de largo: no escribes nada con el reloj corriendo. Al revelar, cuando le toque a esa, te pide escribir qué dijo. También la puedes revelar sin escribirla. Siempre vale 0.','Si contestan escribiendo, el juego te dice cuál es y tú nada más confirmas.','Si te equivocas, usa <b>Deshacer lo último</b>.','El <b>botón grande de abajo</b> siempre dice qué sigue.'])}<button class="sec" data-hoja="reglas">Reglas del juego</button>`,
 mono:()=>`<h2>Tu personaje</h2>${escoge()}<button data-ac="gmono">Guardar</button>`,
 nombres:()=>`<h2>Nombre de las familias</h2><form data-f="nombres" class="di">${[0,1].map(k=>`<label for="fn${k}">${k?'La turquesa':'La rosa'}</label><input id="fn${k}" maxlength="${LARGO}" autocomplete="off" placeholder="${FAM[k]}" value="${esc(noms?.[k]??(Q.cfg(S).n[k]===FAM[k]?'':Q.cfg(S).n[k]))}">`).join('')}<button>Guardar</button></form>`,
 tele:()=>`<h2>Conectar la tele</h2>${pasos([`En una computadora conectada a la tele abre <b>${LTELE().replace(/^https?:\/\//,'')}</b>`,`Toca <b>Ya tengo un código</b> y escribe <b>${J}</b>.`])}<button class="sec" data-ac="ctele">Copiar la liga de la tele</button>`,
 gente(){const L=Q.gente(S),v=Q.j(S),P=Q.pres(S),org=soyOrg(),c=Q.cfg(S),F=Q.fams(S);
  return`<h2>Gente <small>${L.length||''}</small></h2><form data-f="agrega"><label for="agr">Agregar a alguien sin celular</label><div class="fila"><input id="agr" maxlength="${LARGO}" autocomplete="off" placeholder="Nombre"><button>Agregar</button></div></form>${L.length?`<ul class="lis">${L.map(z=>{const k=F.findIndex(f=>f.some(q=>q.p===z.p)),d=[z.p===P?'está dirigiendo':esc(c.n[k]),!z.u&&'sin celular'].filter(Boolean).join(' · '),B=[];if(ops===z.p){if(k>=0)B.push(`<button class="sec" data-ac="cambiaf" data-p="${z.p}" data-k="${1-k}">Pasar a ${esc(c.n[1-k])}</button>`);if(v.e==='juega'&&k===v.tu&&v.pe!==z.p)B.push(`<button class="sec" data-ac="turno" data-p="${z.p}">Que conteste ahora</button>`);if(org&&z.u&&z.p!==P)B.push(`<button class="sec" data-ac="pasa" data-p="${z.p}">${conf==='pasa'?'¿Seguro? Toca otra vez':'Que dirija esta persona'}</button>`);if(org||!z.u)B.push(`<button class="roj" data-ac="quita" data-p="${z.p}">${conf==='quita-'+z.p?'¿Seguro? Toca otra vez':'Quitar del juego'}</button>`)}
   return`<li><button class="per" data-ops="${z.p}" aria-expanded="${ops===z.p}">${monito(z.a)}<span>${esc(z.n)}${d?`<small>${d}</small>`:''}</span><i>${ops===z.p?'⌃':'⌄'}</i></button>${B.length?`<div class="ops">${B.join('')}</div>`:''}</li>`}).join('')}</ul>`:''}${org&&P?`<button class="sec" data-ac="retoma">${conf==='retoma'?'¿Seguro? Toca otra vez':'Volver a dirigir yo'}</button>`:''}${org?`<button class="lig" data-ac="cierra">${S.cfg?.cer?'La entrada está cerrada. Abrirla':'Cerrar la entrada para que ya nadie se una'}</button>`:''}`},
 menu(){const v=Q.j(S),A=mando(),org=soyOrg(),ju=v.e&&v.e!=='fin';
  if(!A&&rol==='part')return`<h2>Menú</h2><button class="sec" data-hoja="reglas">Cómo se juega</button><button class="sec" data-hoja="mono">Cambiar mi personaje</button>${org?'<button class="sec" data-ac="sigue" data-r="org">Volver a organizar</button>':''}<button class="roj" data-ac="mevoy">${conf==='mevoy'?'¿Seguro? Toca otra vez':'Salirme del juego'}</button>`;
  return`<h2>Menú</h2><button class="sec" data-hoja="gente">Gente: agregar, quitar o pasar el control</button>${A?'<button class="sec" data-hoja="nombres">Nombre de las familias</button>':''}<button class="sec" data-hoja="dirigir">Cómo se dirige</button>${org?'<button class="sec" data-hoja="tele">Conectar la tele</button>':''}${A&&ju?`<button class="sec" data-ac="termina">${conf==='termina'?'¿Seguro? Toca otra vez':'Terminar la partida aquí'}</button><button class="sec" data-ac="cero">${conf==='cero'?'¿Seguro? Se pierden los puntos':'Cancelar y volver a la sala de espera'}</button>`:''}${org?`<button class="roj" data-ac="borra">${conf==='borra'?'¿Seguro? No se puede deshacer':'Cerrar el juego y sacar a todos'}</button>`:''}`},
};
function hoja(k){
 const h=$('hoja');if(k&&k!=='reglas'&&!S)k='';if(hojaK!==k)ops='';hojaK=k;if(!k){h.hidden=true;h._h=null;h.innerHTML='';return}h.hidden=false;
 setF(h,`<div role="dialog" aria-modal="true"><button class="equis" data-ac="cierrah" aria-label="Cerrar">✕</button>${HO[k]()}</div>`)}

/* ---- Lo que hace cada botón ---- */
/* Manda un paso. Antes guarda cómo estaba, por si hay que deshacerlo */
async function paso_(u,guarda=true){if(!u)return false;const s=S.juego?.s||'';ocup=true;pinta();const ok=await doit(u);if(ok&&guarda&&s)atrasL=[...atrasL,s].slice(-12);ocup=false;conf='';vibra(30);pinta();return ok}
async function avanza(id){
 const[k,x]=id.split('~'),[a,z]=k.split('.'),v=Q.j(S),P=window.PREGUNTAS,R=busP(v.q?.id)?.r;if(ocup||!mando()||+x!==v.x)return;
 if((a==='fin'&&v.e==='cobra'||a==='otra'&&v.f==='lee')&&!pide2(id))return;const d=Q.dijo(S,v)[0],quien={p:d?.p,s:typeof d?.v==='string'?d.v:''};let u=null;
 if(a==='empieza'){atrasL=[];par=[];u=W(S,'empieza')}
 else if(a==='ronda'||a==='otra'){if(P)u=W(S,a,{q:escogeP(P,v.u)[0]})}
 else if(a==='toca')u=W(S,'toca',{k:+z});
 else if(a==='si')u=W(S,'si',{i:+z,R,...quien});else if(a==='no')u=W(S,'no',{R,...quien});
 else if(a==='jp')u=W(S,'jp',{pasa:z==='p'});
 else if(a==='final'){par=[];u=W(S,'final')}
 else if(a==='listos'){if(P)u=W(S,'listos',{ps:[par[0],par[1]||par[0]],qs:escogeP(P,v.u,5,true)})}
 else if(a==='corre')u=W(S,'corre',{now:now()});else if(a==='ver'||a==='pun')u=W(S,a,{s:borra_(v,a==='ver'?v.vi:v.vp)});else u=W(S,a);
 const ok=await paso_(u,!['empieza','cero'].includes(a));if(ok){corr=-1;if(['corre','cero','empieza'].includes(a))atrasL=[];if(a==='empieza')SS.set('bor',bor={});scrollTo({top:0,behavior:'smooth'})}}
/* Dinero Rápido: quien dirige toca la respuesta; k es su número, o -1 si no está */
async function rapida(k,txt=''){const v=Q.j(S);if(ocup||!mando()||v.e!=='rap'||v.f!=='c'||now()<v.ini)return;const q=busP(v.qs[v.i].id);if(!q)return;
 if(k>=0&&v.vu&&v.ra[0][v.i]?.[2]===k){vibra([60,40,60]);return paso_(W(S,'repite'),false)}
 return paso_(W(S,'ra',{i:k,s:k>=0?q.r[k][0]:txt,pt:k>=0?q.r[k][1]:0}),false)}
let pica=0;
async function contesta(r){const v=Q.j(S);if(r===undefined||!Q.pide(S,v).L.includes(yo())||Date.now()-pica<200||r===1&&S.resp?.[yo()]?.x===v.x)return;pica=Date.now();vibra(40);envX=v.x;try{await db.update(J,{['resp/'+yo()]:{x:v.x,v:r,t:TS}})}catch(e){/* Si alguien más ganó el botón, el paso ya cambió y no hay nada que avisar */await new Promise(z=>setTimeout(z,400));if(Q.j(S).x===v.x)aviso('No se pudo guardar. Intenta otra vez.',1)}pinta()}
/* Lo que avanza solo, en el aparato de quien dirige: el botón del duelo, lo que escriben en el Dinero Rápido y el final del reloj */
async function revisa(){
 if(!db||!S||ocup||!mando())return;const v=Q.j(S);if(autoX===v.x&&Date.now()-autoT<2500)return;const d=Q.dijo(S,v)[0];let f=null;
 if(v.e==='duelo'&&v.f==='lee'&&d)f=()=>db.update(J,W(S,'toca',{k:v.du.indexOf(d.p)}));
 else if(v.e==='rap'&&v.f==='c'){if(now()>v.fin+(d?0:500))f=()=>db.update(J,W(S,'tiempo'));else if(d&&window.PREGUNTAS)f=()=>d.v==='~'?db.update(J,W(S,'paso')):rapida(entiende(d.v,busP(v.qs[v.i].id).r),String(d.v))}
 if(!f)return;autoX=v.x;autoT=Date.now();try{await f()}catch(e){console.warn(e)}}
const AC={
 mono(d){mono=(mono/10|0)*10+((mono%10)+ +d.d+10)%10;LS.set('mono',mono);guardaNom();pinta()},tono(d){mono=+d.c*10+mono%10;LS.set('mono',mono);guardaNom();pinta()},
 async gmono(){hoja('');if(yoG())await doit({['gente/'+yo()+'/a']:mono})},edita(){ed=true;pinta();$('rsp')?.focus()},
 aj:d=>doit({'cfg/s':ajuste(S,JSON.parse(d.n))}),fam(d){fam=+d.k;guardaNom();pinta()},
 cambiaf:d=>doit({['gente/'+d.p+'/e']:+d.k}),
 async reparte(){const u={};revuelve(Q.juegan(S)).forEach((z,i)=>u['gente/'+z.p+'/e']=i%2);await doit(u,'¡Revueltos!')},
 par(d){par=par.includes(d.p)?par.filter(p=>p!==d.p):[...par,d.p].slice(-2);pinta()},parazar(){par=revuelve(Q.fams(S)[Q.j(S).tu].map(z=>z.p)).slice(0,2);pinta()},
 corr(d){corr=corr===+d.i?-1:+d.i;pinta()},
 async deshaz(){if(!pide2('deshaz'))return;const s=atrasL.at(-1);if(!s)return;const u=W(S,'deshaz',{s});if(await paso_(u,false)){atrasL=atrasL.slice(0,-1);pinta()}},
 async turno(d){hoja('');await paso_(W(S,'turno',{p:d.p}))},
 async retoma(){if(pide2('retoma')){hoja('');await doit({pres:null},'Ahora diriges tú')}},
 async pasa(d){if(!pide2('pasa'))return;const n=S.gente?.[d.p]?.n;hoja('');await doit({pres:d.p},'Ahora dirige '+n)},
 cod(){paso='cod';msg='';pinta()},org(){paso='org';msg='';pinta()},atras(){paso='';msg='';pinta()},
 async nuevo(){try{await hazJuego()}catch(e){console.warn(e);falla('No se pudo hacer el juego. Revisa tu internet.')}},
 sigue:d=>{hoja('');va(d.r)},
 async otroj(){await pon('');paso='';msg='';pinta()},
 async termina(){if(!pide2('termina'))return;hoja('');await paso_(W(S,'fin',{ya:1}))},
 async quita(d){const p=d.p;if(!pide2('quita-'+p))return;await doit({['gente/'+p]:null,...(S.pres===p?{pres:null}:{})})},
 cierra:()=>doit({'cfg/cer':S.cfg?.cer?null:true},S.cfg?.cer?'Ya pueden entrar':'Ya nadie más puede entrar'),
 async comparte(){const url=LIGA(J);try{if(navigator.share)return await navigator.share({title:'100 mexicanos dijeron',text:'Entra a jugar «100 mexicanos dijeron». Escribe tu nombre y listo.',url})}catch(e){if(e.name==='AbortError')return}copia(url,'Liga copiada')},
 ctele(){copia(LTELE()+'#'+J,'Liga copiada. Ábrela en la computadora')},
 async cero(){if(pide2('cero')){atrasL=[];hoja('');await doit(W(S,'cero'),'Todos de regreso en la sala')}},
 async borra(){if(!pide2('borra'))return;try{const j=J;await db.borra(j);await pon('');sale('Se cerró el juego.')}catch(e){aviso('No se pudo cerrar. Intenta otra vez.',1)}},
 async mevoy(){if(!pide2('mevoy'))return;antes={};if(await doit({['gente/'+yo()]:null,...(S.pres===yo()?{pres:null}:{})}))sale()},
 cierrah:()=>hoja(''),
};
const guardaNom=()=>{const i=$('nom');if(i){bNom=i.value;document.activeElement?.blur()}};
async function copia(t,ok){try{await navigator.clipboard.writeText(t);aviso(ok)}catch(e){aviso(t)}}
document.addEventListener('click',async ev=>{
 const b=ev.target.closest('button');if(!b){if(ev.target===$('hoja'))hoja('');return}if(b.disabled||b.closest('[inert]'))return;const d=b.dataset;
 if(d.yo)return contesta(1);if(d.jp)return contesta(d.jp);
 if(d.paso)return mando()?paso_(W(S,'paso'),false):contesta('~');
 if(d.si!==undefined)return avanza('si.'+d.si+'~'+Q.j(S).x);if(d.ra!==undefined)return rapida(+d.ra);
 if(d.corr){const[i,k]=d.corr.split('.').map(Number),v=Q.j(S),r=busP(v.qs[i].id)?.r[k];corr=-1;return paso_(W(S,'corrige',{q:i,i:k,s:r?r[0]:borra_(v,i),pt:r?r[1]:0}),v.f==='v')}
 if(d.ops!==undefined){ops=ops===d.ops?'':d.ops;conf='';return hoja('gente')}
 if(d.hoja){conf='';noms=null;return hoja(d.hoja)}
 if(d.v)return avanza(d.v);
 if(d.ac){if(vista.startsWith('entrada')&&!/mono|tono|fam/.test(d.ac))document.activeElement?.blur();if(b._oc)return;b._oc=1;try{await AC[d.ac](d)}finally{b._oc=0}}
});
/* El botón del duelo cuenta desde que se pone el dedo, no cuando se levanta */
document.addEventListener('pointerdown',ev=>{const b=ev.target.closest('button[data-yo]');if(b&&!b.disabled)contesta(1)});
document.addEventListener('submit',async ev=>{
 ev.preventDefault();const f=ev.target,k=f.dataset.f,b=f.querySelector('button:not([type=button])');if(b.disabled)return;const val=i=>f.querySelector('#'+i)?.value;b.disabled=true;
 try{
  if(k==='es'){const v=Q.j(S),i=+f.querySelector('input').id.slice(2),t=borra_(v,i);if(!t)return f.querySelector('input').focus();document.activeElement?.blur();if(falta_(v)&&i===v.vi)await avanza('ver~'+v.x);return}
  if(!['agrega','di'].includes(k))document.activeElement?.blur();
  if(k==='cod'&&await busca(val('cod'))){paso='';msg='';pinta()}
  if(k==='part')await entra(val('nom'));
  if(k==='org')await dirige(val('cod'),val('cla'));
  if(k==='di'){const i=$('rsp'),t=junta(i.value,40),v=Q.j(S);if(!t)return i.focus();if(envX===v.x&&v.e==='rap')return;i.value='';ed=false;if(v.e!=='rap')i.blur();await contesta(t)}
  if(k==='nombres'){const n=[0,1].map(i=>junta(val('fn'+i)));noms=null;hoja('');await doit({'cfg/s':ajuste(S,{n})},'Nombres guardados')}
  if(k==='agrega'){const i=$('agr'),n=junta(i.value);if(!n)return i.focus();if(Q.gente(S).some(x=>igual(x.n)===igual(n)))return aviso('Ya hay alguien con ese nombre',1);if(await doit({['gente/_'+codigo(8)]:{n,a:otroMono(),t:TS,e:Q.menor(S)}},n+' ya está en la sala')){i.value='';i.blur();$('hoja')._h=null;pinta()}}
 }catch(e){console.warn(e);falla('No se pudo. Revisa tu internet e intenta otra vez.')}finally{b.disabled=false}
});
document.addEventListener('input',e=>{const t=e.target;if(t.dataset.es){bor[t.dataset.es]=t.value;SS.set('bor',bor);return}if(t.id==='nom')bNom=t.value;if(t.id==='cod')bCod=t.value;if(/^fn\d$/.test(t.id)){noms??=[$('fn0').value,$('fn1').value];noms[+t.id[2]]=t.value}if(t.id==='cla'){t.value=t.value.replace(/\D/g,'');bCla=t.value}});
/* Mientras hay un dedo en la pantalla no se repinta, para no perder el toque */
addEventListener('pointerdown',()=>tick=Date.now(),true);for(const e of['pointerup','pointercancel'])addEventListener(e,()=>setTimeout(()=>{tick=0;if(pend)pinta()},60),true);
addEventListener('keydown',e=>{if(e.key==='Escape'&&hojaK)return hoja('');if(e.code==='Space'&&!/INPUT|BUTTON/.test(document.activeElement?.tagName)){const b=document.querySelector('button[data-yo]');if(b&&!b.disabled){e.preventDefault();contesta(1)}}});
/* La liga trae el código y, si es la de quien dirige, también la clave: #ABCD.1234 */
const deLiga=()=>{const h=location.hash.slice(1);return{j:limpia(h),c:(h.match(/\.(\d{4})$/)||[])[1]||''}};
addEventListener('hashchange',async()=>{const{j,c}=deLiga();if(!db||j.length!==4||j===J&&!c)return;rol='';if(j!==J)await pon(j);if(c)await dirige(j,c);pinta()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&db)pinta()});
try{let wl;document.addEventListener('click',async()=>{if(!wl||wl.released)try{wl=await navigator.wakeLock?.request('screen')}catch(e){}})}catch(e){}
/* Versión nueva: el celular se cambia solo cuando está quieto, nunca a media partida ni mientras se escribe */
let quieto=Date.now();for(const e of['pointerdown','keydown'])addEventListener(e,()=>quieto=Date.now(),true);
const libre=()=>!document.hidden&&!hojaK&&!ocup&&!/INPUT|SELECT/.test(document.activeElement?.tagName)&&Date.now()-quieto>15000&&!(S&&Q.j(S).e);
setInterval(async()=>{if(!libre())return;try{const v=(await(await fetch('version.txt?n='+Date.now(),{cache:'no-store'})).text()).trim(),[p,h]=(SS.get('int')||'').split('|');if(!/^\d+$/.test(v)||!VER||v===VER||p===v&&Date.now()-h<18e4||!libre())return;SS.set('int',v+'|'+Date.now());location.reload()}catch(e){}},30000);

(async()=>{
 const aqui=/[?&]dirige/.test(location.search);V.carga();
 for(;;){try{db=await abreBase(window.CONEX);break}catch(e){console.warn(e);set(app,`<div class="ini">${LOGO}<p class="mal">No hay conexión. Intentando otra vez…</p></div>`);vista='';await new Promise(r=>setTimeout(r,3000))}}
 /* La liga del código manda; si no trae, se regresa al último juego de este celular mientras siga vivo */
 const{j:h,c}=deLiga(),j=h.length===4?h:LS.get('j','');
 if(j){let x=await pon(j);const r=SS.get('rol')||(h===LS.get('ult')||!h?LS.get('rol'):'');if(!x&&!h)await pon('');
  /* Dirigir desde la misma computadora de la tele: comparten la clave del aparato */
  else if(x&&aqui&&x.org===yo()){if(!Q.cfg(x).aqui){await doit({'cfg/s':ajuste(x,{aqui:1})})}va('org')}
  else if(x&&c){paso='org';bCla=c;pinta();await dirige(j,c)}
  else if(x&&r&&(r==='org'?soyOrg():yoG()))rol=r==='org'?'org':'part'}
 pinta();
 let sin=0,refresca=0;setInterval(()=>{revisa();if(vista==='juego'&&!(tick&&Date.now()-tick<1500))partida()},200);
 setInterval(()=>{sin=db.online()?0:sin+1;$('red').hidden=sin<5;if(J&&S)LS.set('ult',J);if(J&&soyOrg()&&now()-(S.t||0)>36e5&&now()-refresca>6e4){refresca=now();db.update(J,{t:TS}).catch(()=>{})}},1000);
})();
}
