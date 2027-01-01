/* Lo que se ve en la tele: convierte el estado del juego en cámara, tablero, marcadores, personas y letreros.
   Todo sale de juego/t y del reloj de la base, así que si la pantalla se recarga a medias sigue donde iba */
const Escena=(()=>{
 const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),VER=(document.currentScript.src.match(/v=(\d+)/)||[])[1]||'1',quieto=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const set=(e,h)=>{if(e._h!==h){e._h=h;e.innerHTML=h;return true}return false},cl=(e,c)=>{if(e._c!==c){e._c=c;e.className=c}},on=(e,k,v)=>e.classList.toggle(k,!!v);
 const s1=x=>Math.min(1,Math.max(0,x)),s01=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)},mez=(a,b,t)=>a+(b-a)*t;
 let S=null,J='',clave='',now=()=>Date.now(),suena=()=>{},cama=()=>{},listo=false,prende_=0,port='',M=null,hoja=null,lento=false,dpr=1,ult=0,gente=new Map(),sala='foro',cam={x:960,y:540,z:1},FO=[[],[]],hechos=new Set(),xx=-1;
 /* Cuánto mide el dibujo en esta pantalla */
 const fit=()=>Math.min(innerWidth/1920,innerHeight/1080);
 const barra=x=>$('ba').style.transform=`scaleX(${x})`;
 const img=(s)=>new Promise((a,b)=>{const i=new Image();i.onload=()=>a(i);i.onerror=b;i.src=s});
 let car=null;const carga=()=>car??=(async()=>{barra(.15);const u=n=>`foro/${n}.webp?v=${VER}`;await Promise.all([img(u('foro')),img(u('mesas')),img(u('logo')),...['700','900'].map(w=>document.fonts.load(w+' 40px Montserrat','A¿'))]);barra(.5);
  const F=await(await fetch('foro/focos.json?v='+VER)).json();FO=F;
  try{M=await(await import('./monitos3d.js?v='+VER)).crea($('gente'),{ver:VER})}catch(e){console.warn('sin 3D:',e?.message||e);const c=$('gente').cloneNode();$('gente').replaceWith(c);hoja=await img(u('monitos'));M=plano(c)}
  dpr=Math.min(2,devicePixelRatio||1);mide();barra(1);for(const n of['rapido','vacio']){const e=$('pl-'+n);e.src=u(n)}})().catch(e=>{car=null;throw e});
 function mide(){if(M)M.tamano(innerWidth,innerHeight,Math.min(dpr,Math.sqrt((lento?1.1e6:3.4e6)/(innerWidth*innerHeight))))}
 /* En un aparato sin 3D, las personas salen de una hoja de dibujos */
 const plano=c=>{const x=c.getContext('2d');let r=1;return{tamano(w,h,q){r=q;c.width=w*q;c.height=h*q},pinta(G,k,w,h){x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,c.width,c.height);for(const q of[...G].sort((a,b)=>a.z-b.z)){const[X,Y,a]=donde(q.x,q.y,q.z),H=240*a*q.e*k.k*r,W=H*2/3,px=((X-k.x)*k.k+w/2)*r,py=((Y-k.y)*k.k+h/2)*r;x.drawImage(hoja,(q.a%10)*160,(q.a/10|0)*240,160,240,px-W/2,py-H*.985,W,H)}}}};
 /* De un punto del foro al punto del dibujo. z: hacia el público */
 const donde=(x,y,z)=>{const a=22/(22-z);return[960+100*x*a,1080-100*(5.4+(y-5.4)*a),a]};

 /* ---- Personas ---- */
 const PISO=1.05,ALTO=PISO+.60,DEMO=[[34,1,76,8,45],[63,22,97,50,19]];
 /* En su mesa: hasta cinco van con espacio; si son más, se juntan y se turnan adelante y atrás */
 const mesa=(k,i,n)=>{const p=n>5?5.3/(n-1):1.14,s=k?1:-1;return{x:s*5.9+(i-(n-1)/2)*p,y:ALTO+(n>5&&i%2?.34:0),z:n>5?(i%2?-.55:.30):.1,e:n>8?.78:n>5?.84:.95,g:-s*.16}};
 function lugares(v,d,t){
  const L=[],F=S?Q.fams(S):[[],[]],vacio=!S||Q.sinDir(S);
  if(vacio){DEMO.forEach((D,k)=>D.forEach((a,i)=>L.push({p:'m'+k+i,a,n:'',...mesa(k,i,5),ola:i+k*5})));return L}
  const N=p=>Q.nom(S,v,p),A=p=>Q.mono(S,v,p);
  if(sala==='rapido'){if(v.ps)v.ps.forEach((p,k)=>{if(k&&v.ps[0]===p)return;const toca=v.vu===k&&v.f!=='v';L.push({p:p+k,id:p,a:A(p),n:N(p),x:k?8:-8,y:2.0,z:0,e:1.12,g:(k?-1:1)*(toca?.12:.3),yo:v.vu===k,feliz:v.f==='v'&&v.vp===5&&d>TMP.punto&&Q.total(v)>=META,bajo:1})});return L}
  if(sala==='vacio'){const g=v.ga,W=g===null||g===undefined?[]:F[g],n=Math.min(W.length,9);W.slice(0,9).forEach((q,i)=>L.push({p:q.p,a:q.a,n:q.n,x:(i-(n-1)/2)*Math.min(1.7,11/n),y:PISO,z:2.6,e:1.12,g:0,feliz:1,ola:i,bajo:1}));
   const O=g===null||g===undefined?[...F[0],...F[1]]:F[1-g],m=Math.min(O.length,12);O.slice(0,12).forEach((q,i)=>L.push({p:q.p,a:q.a,n:'',x:(i-(m-1)/2)*Math.min(1.35,14/m),y:PISO,z:-1.6,e:.8,g:0}));return L}
  const duelo=v.e==='duelo'||v.e==='juega'&&v.ul?.t==='jp'&&d<.4;
  F.forEach((f,k)=>{let V=f.slice(0,10);const im=v.pe||v.du[k];if(im&&f.length>10&&!V.some(q=>q.p===im)){const q=f.find(q=>q.p===im);if(q)V=[...V.slice(0,9),q]}
   V.forEach((q,i)=>{const b=mesa(k,i,V.length),dl=duelo&&v.du[k]===q.p;
    if(dl){const br=v.f==='resp'&&v.bz===k||v.f==='gana'&&v.tu===k;L.push({p:q.p,a:q.a,n:q.n,x:(k?1:-1)*1.95,y:PISO,z:1.0,e:1.02,g:(k?-1:1)*.42,arco:1.6,yo:br,bajo:0,lat:k?1:-1,feliz:v.f==='gana'&&v.tu===k,braz:v.f==='lee'?.25:v.ul?.t==='toca'&&v.bz===k&&d<1.4?1:0});return}
    const pe=v.e==='juega'&&v.pe===q.p,fe=v.e==='fam'&&(d>.5&&d<3.6&&k===0||d>3.7&&d<7&&k===1)||v.e==='cobra'&&v.ga===k&&d>Q.paga(v)-.3||v.e==='robo'&&v.tu===k&&d>1.8&&d<4.5||v.e==='rap'&&v.f==='elige'&&v.tu===k;
    const jt=v.e==='robo'&&v.tu===k?Math.sin(t*2.4+i*1.7)*.75:0;
    L.push({p:q.p,a:q.a,n:q.n,an:V.length>5?530/(V.length-1):114,...b,g:b.g+jt,z:b.z+(pe?.28:0),y:b.y+(pe?.24:0),yo:pe,feliz:fe,ola:fe?i:undefined,ve:!v.e||v.e==='fam'||pe||v.e==='rap'&&v.f==='elige'&&v.tu===k,triste:v.e==='cobra'&&v.ga!==k})})});
  return L}
 function mueve(L,dt,t){const vi=new Set(),out=[];
  for(const o of L){vi.add(o.p);let q=gente.get(o.p);if(!q){q={x:o.x,y:o.y+(S?3.2:0),z:o.z,g:o.g,e:o.e,v:0,ph:suerte(o.p),b:0};if(cuadro.salto)q.y=o.y;else if(S&&!Q.j(S).e)suena('foro','poco',.5);gente.set(o.p,q)}
   if(q.m1&&Math.hypot(q.mx-o.x,q.mz-o.z)>1&&Math.hypot(o.x-q.x,o.z-q.z)>1)q.arco={t:0,x:q.x,y:q.y,z:q.z,e:q.e,g:q.g};q.m1=1;q.mx=o.x;q.mz=o.z;
   let ap=0,la=0,y=0;
   if(q.arco){const c=q.arco;c.t=Math.min(1,c.t+dt/.95);const k=c.t<.14?0:(c.t-.14)/.86,s=k*k*(3-2*k);ap=c.t<.14?.24*Math.sin(c.t/.14*Math.PI):0;q.x=mez(c.x,o.x,s);q.z=mez(c.z,o.z,s);q.y=mez(c.y,o.y,s)+1.5*4*k*(1-k);q.e=mez(c.e,o.e,s);q.g=mez(c.g,o.g,s)+(1-s)*0;if(c.t>=1){q.arco=null;q.cae=0}}
   else{const k=1-Math.exp(-dt*6);q.x+=(o.x-q.x)*k;q.z+=(o.z-q.z)*k;q.e+=(o.e-q.e)*k;q.g+=(o.g-q.g)*k;if(q.y>o.y+.45){q.v-=17*dt;q.y+=q.v*dt;if(q.y<=o.y){q.y=o.y;q.cae=0;q.v=0}}else{q.v=0;q.y+=(o.y-q.y)*Math.min(1,dt*9)}
    if(o.feliz||o.ola!==undefined){const f=(o.feliz?t*1.75+(o.ola??q.ph*.37)*.17:t*.5-o.ola*.1+9)%1,l=o.feliz?.62:.22;if(f<l){const z=f/l;y+=(o.feliz?.52:.3)*4*z*(1-z)}if(f<.05||f>.95)ap+=.1}
    else if(o.yo)y+=.10*Math.abs(Math.sin(t*4.2));
    else{const f=(t*.14+q.ph*.37)%1;if(f<.06){const z=f/.06;y+=.16*4*z*(1-z)}}}
   if(q.cae!==undefined){q.cae+=dt;if(q.cae<.5)ap+=.26*Math.exp(-q.cae*9)*Math.cos(q.cae*22);else q.cae=undefined}
   q.b+=((o.braz??(o.feliz?.95:0))-q.b)*(1-Math.exp(-dt*12));ap+=.013*Math.sin(t*2.1+q.ph)+(o.triste?.05:0);la+=o.feliz?.07*Math.sin(t*6+q.ph):0;
   out.push({o,k:o.p,a:o.a,x:q.x,y:q.y+(quieto?0:y),z:q.z,e:q.e,giro:q.g+.10*Math.sin(t*.7+q.ph),ap,la,fase:t*7+q.ph,pier:0,braz:q.b,piso:o.y})}
  for(const k of gente.keys())if(!vi.has(k))gente.delete(k);return out}

 /* ---- Tablero y letreros ---- */
 const letra=(s,base,cabe)=>Math.min(base,cabe/Math.max(1,s.length));
 const cabe=(s,anchos,altos,max,min=20)=>{/* el tamaño más grande con el que el texto entra en su caja */for(let z=max;z>min;z-=2){const W=s.split(' ');let n=1,l=0,ok=true;for(const w of W){const a=w.length*z*.68;if(a>anchos)ok=false;if(l&&l+a+z*.3>anchos){n++;l=a}else l+=(l?z*.3:0)+a}if(ok&&n*z*1.06<=altos)return z}return min};
 const FN=()=>Q.cfg(S).n;
 const marca={v:[0,0],de:[0,0],a:[0,0],t:[0,0]};
 /* Una respuesta se escribe letra por letra y va borrando los puntos. p: de 0 (puros puntos) a 1 (completa) */
 function llena(e,tx,z){const s=e.querySelector('.le');e._p=-1;e._m=null;s.innerHTML=tx.split(' ').map(w=>`<span>${[...w].map(c=>`<i>${esc(c)}</i>`).join('')}</span>`).join(' ');s.style.fontSize=z+'px'}
 function escribe(e,p){if(e._p===p)return;e._p=p;const s=e.querySelector('.le'),L=s.querySelectorAll('i'),pu=e.querySelector('.pu');
  if(!e._m&&p>0){/* en qué momento sale cada letra y hasta dónde quedan borrados los puntos */
   let su=0,y=null,x0=0,re=1,an=0;const m=[...L].map((l,i)=>{const r=l.offsetLeft+l.offsetWidth;if(y!==null&&l.offsetTop>y+4){su+=x0;re=0}y=l.offsetTop;x0=r;if(re)an=r;return[su+r||i+1,an]});/* si va en varios renglones, los puntos se terminan de borrar con el primero, para que no se encimen */if(!re){const W=pu.offsetWidth,k=W/(an||W);for(const q of m)q[1]=Math.min(W,q[1]*k)}const to=m.at(-1)?.[0]||1,f=Math.min(.92,.5+.42*to/(s.offsetWidth||334));e._m={f,m:m.map(([a,b])=>[a/to*f,b])}}
  const M=e._m;let x=0;L.forEach((l,i)=>{const ve=p>0&&p>=M.m[i][0]-1e-6;on(l,'on',ve);if(ve)x=M.m[i][1]});
  if(M&&p>M.f)x+=(pu.offsetWidth-x)*(p-M.f)/(1-M.f);pu.style.clipPath=p>=1?'inset(0 0 0 100%)':x?`inset(0 0 0 ${x.toFixed(1)}px)`:''}
 function tablero(v,d){
  const lob=S&&!Q.sinDir(S)&&!v.e,sin=!!S&&Q.sinDir(S),F=S?Q.fams(S):[[],[]],P=$('preg'),T=$('tab'),logo=`<img src="foro/logo.webp?v=${VER}" alt="100 mexicanos dijeron">`;
  const veces=v.mu>1?(v.mu===2?' · Puntos dobles':' · Puntos triples'):'',tit=v.r>Q.cfg(S).r?'Desempate':'Ronda '+v.r;
  let p=logo;if(v.q&&['duelo','juega','robo','cobra'].includes(v.e))p=v.f==='llama'?`<div><small>Duelo</small><span style="font-size:58px">${tit}${veces}</span></div>`:`<div style="font-size:${cabe(v.q.t,1010,112,58)}px">${esc(v.q.t)}</div>`;
  if(v.e==='rap'&&v.f==='elige')p='<div><small>Ya llegaron al</small><span style="font-size:62px">Dinero Rápido</span></div>';
  set(P,p);
  /* Qué enseña el tablero */
  let h='';const resp=v.q&&['duelo','juega','robo','cobra'].includes(v.e)&&v.f!=='llama';
  if(!S)h=port;
  else if(sin)h=`<div class="vis"><div class="qr">${svgQR(trazoQR(LIGA(J)+'.'+clave),'Código para dirigir')}</div><div class="tx"><h2>¿Quién va a dirigir?</h2><p>Esa persona escanea este código.<br>Lee las preguntas y ve las respuestas.</p><div class="par2"><p>Código<b>${esc(J)}</b></p><p>Clave<b>${clave}</b></p></div><button data-a="aqui">O dirigir desde esta computadora</button></div></div>`;
  else if(lob){const n=F[0].length+F[1].length;h=`<div class="vis"><div class="qr">${svgQR(trazoQR(LIGA(J)),'Código para entrar al juego')}</div><div class="tx"><h2>Entra a jugar</h2><p>Escanea con tu celular<br>o entra a ${esc(location.host+location.pathname.replace(/[^/]*$/,''))}</p><b class="cod">${esc(J)}</b><p class="cu">${n?n+(n>1?' ya entraron':' ya entró'):'Todavía no entra nadie'}</p></div></div>`}
  else if(v.e==='fam'||v.e==='duelo'&&v.f==='llama'){const D=v.e==='duelo',n=[0,1].map(k=>D?Q.nom(S,v,v.du[k]):FN()[k]);h=`<div class="vis vs">${n.map((x,k)=>`<div><small>${esc(D?FN()[k]:F[k].length+(F[k].length>1?' jugadores':' jugador'))}</small><b style="font-size:${cabe(x,360,250,84)}px">${esc(x)}</b></div>`).join('')}<i>VS</i></div>`}
  else if(v.e==='rap'){h=`<div class="vis gano"><small>${esc(FN()[v.tu])}</small><h2 style="font-size:96px">¡Al final!</h2><p>Dos personas contestan cinco preguntas.<br>Si juntan ${META} puntos, ganan el Dinero Rápido.</p></div>`}
  else if(v.e==='fin'){const g=v.ga,si=v.tot!==null&&v.tot!==undefined;h=g===null||g===undefined?'<div class="vis gano"><h2>¡Empate!</h2><p>Gracias por jugar</p></div>':`<div class="vis gano"><small>${si&&v.tot>=META?'¡Ganaron el Dinero Rápido!':'Tenemos ganadores'}</small><h2 style="font-size:${cabe(FN()[g],1000,220,118)}px">¡${esc(FN()[g])}!</h2><p>${v.pts[g]} puntos${si?` · Dinero Rápido: ${v.tot}`:''}</p></div>`}
  if(!resp){T._q='';if(!(T.contains(document.activeElement)&&document.activeElement.tagName==='INPUT'&&T._h&&h.includes('<form')))set(T,h)}
  else{ /* las respuestas: cada una es un renglón de puntos que se borran mientras se escribe */
   const k=v.g+v.q.id;if(T._q!==k){T._q=k;T._h='';const n=v.ab.length;T.innerHTML=`<div class="resp" style="--f:${Math.ceil(Math.max(6,n)/2)}">${Array.from({length:Math.max(6,n)},(_,i)=>i<n?`<div class="r" style="--i:${i}"><b class="nu">${i+1}</b><div class="lu"><u class="pu"></u><p class="le"></p></div><b class="pt"></b></div>`:`<div class="r vac" style="--i:${i}"></div>`).join('')}</div>`}
   const C=T.firstChild.children,faltan=v.e==='cobra'?v.ab.map((a,i)=>a[2]?i:-1).filter(i=>i>=0).reverse():[];
   v.ab.forEach((a,i)=>{const e=C[i],ul=v.ul?.t==='si'&&v.ul.i===i,re=a&&a[2],k=re?faltan.indexOf(i):-1,p=!a?0:s1(re?(d-Q.faltan(v)-k*TMP.resto)/TMP.corta:ul?(d-TMP.abre)/TMP.letras:1),ve=p>=1;
    if(a&&e._t!==a[0]){e._t=a[0];llena(e,a[0],cabe(a[0].toUpperCase(),334,v.ab.length>6?68:118,54,20));e.querySelector('.pt').textContent=a[1]}if(a)escribe(e,p);
    on(e,'ab',ve);on(e,'re',re);on(e,'ya',ul&&ve&&d<4)})}
  /* Marcadores de las familias */
  const ll=v.e==='cobra'?d>Q.paga(v):true;
  [0,1].forEach(k=>{const e=$('f'+k),nom=S?FN()[k]:FAM[k];let pts=v.pts[k];if(v.e==='cobra'&&!ll&&v.ga===k)pts-=v.po;
   const m=marca;if(m.a[k]!==pts){m.de[k]=m.v[k];m.a[k]=pts;m.t[k]=performance.now();if(pts>m.de[k]&&S)on(e,'sube',0),void e.offsetWidth,on(e,'sube',1)}m.v[k]=Math.round(mez(m.de[k],pts,s01((performance.now()-m.t[k])/900)));
   const xs=v.tu===k&&v.e==='juega'?v.st:v.e==='robo'&&v.tu!==k?3:0,ju=v.e==='juega'&&v.tu===k||v.e==='robo'&&v.tu!==k,act=v.e==='juega'||v.e==='robo'?v.tu===k:v.e==='cobra'?v.ga===k:v.e==='duelo'?v.f==='resp'&&v.bz===k||v.f==='gana'&&v.tu===k:v.e==='fam'?(d<3.7)===(k===0):v.e==='fin'?v.ga===k:v.e==='rap'&&v.tu===k;
   const nv=v.ul?.t==='no'&&d<.5?xs-1:xs;
   if(set(e,`<p style="font-size:${cabe(nom,262,88,44,20)}px">${esc(nom)}</p>${!S||sin?'<b></b>':!v.e?`<b>${F[k].length}</b><em>${F[k].length===1?'jugador':'jugadores'}</em>`:`<b class="${m.v[k]>999?'lar':''}"></b><div class="xs">${ju?[1,2,3].map(i=>`<i class="${i<=nv?'on':''}">✕</i>`).join(''):''}</div>`}`)||v.e){if(S&&v.e){const b=e.querySelector('b');if(b.textContent!==String(m.v[k]))b.textContent=m.v[k],b.classList.toggle('lar',m.v[k]>999)}}
   on(e,'on',act&&S&&!!v.e)});
  /* El pozo, con lo que vale la ronda */
  const z=$('pozo'),jg=v.q&&['duelo','juega','robo','cobra'].includes(v.e)&&v.f!=='llama';let po=Q.pozo(v);if(v.ul?.t==='si'&&d<TMP.abre+TMP.letras)po-=v.ab[v.ul.i]?.[1]||0;const mu=v.e==='cobra'&&d>Q.paga(v)-.6;
  on(z,'ve',jg&&(po>0||v.e!=='duelo')&&!(v.e==='cobra'&&d>Q.paga(v)+.1));if(jg){const n=po*(mu?v.mu:1);if(z._n!==n){if(n>(z._n||0))on(z,'pum',0),void z.offsetWidth,on(z,'pum',1);z._n=n}z._v=(z._v??0)+(n-(z._v??0))*.22;if(Math.abs(n-z._v)<.6)z._v=n;set(z,`${Math.round(z._v)}${v.mu>1?`<i>x${v.mu}</i>`:''}`)}
  /* Botones del duelo */
  [0,1].forEach(k=>cl(document.querySelector('.b'+k),`bot b${k}${v.e==='duelo'&&v.f==='lee'?' esp':v.e==='duelo'&&v.f==='resp'&&v.ul?.t==='toca'&&v.bz===k?' ya':''}`))}

 /* ---- Dinero Rápido ---- */
 function rapido(v,d){
  if(!v.ra)return;const R=$('rap'),n=now(),va=v.f==='c'&&n>=v.ini,seg=v.f==='c'?Math.max(0,Math.ceil((v.fin-Math.max(n,v.ini))/1000)):v.f==='l'?RELOJ[Q.cfg(S).tf][v.vu]:0;
  if(!R.firstChild)R.innerHTML=`<div class="rq"></div><div class="rf">${Array.from({length:5},(_,i)=>[0,1].map(k=>`<div class="ra" data-c="${k}${i}"><b class="nu">${i+1}</b><div class="lu"><u class="pu"></u><p class="le"></p></div><b class="pts"></b></div>`).join('')).join('')}<div class="tapado"><b>Aquí no se ve nada</b></div></div><div class="rt"></div>`;
  const N=v.ps.map(p=>Q.nom(S,v,p));
  set(R.children[0],va?`<div style="font-size:${cabe(v.qs[v.i].t,1150,88,46)}px">${esc(v.qs[v.i].t)}</div>`:v.f==='v'&&v.vi>0?`<div style="font-size:${cabe(v.qs[v.vi-1].t,1150,88,46)}px">${esc(v.qs[v.vi-1].t)}</div>`:`<div style="font-size:44px"><span>${v.vu?'Segunda vuelta':'Primera vuelta'}</span> · ${v.f==='v'?'a ver qué dijo '+esc(N[v.vu]):'contesta '+esc(N[v.vu])}</div>`);
  for(const e of R.querySelectorAll('.ra')){const k=+e.dataset.c[0],i=+e.dataset.c[1],a=v.ra[k][i],pas=k<v.vu,ya=pas||v.f==='v'&&k===v.vu&&v.vi>i,pu=pas||ya&&v.vp>i&&(v.vp>i+1||v.ul?.t!=='pun'||d>TMP.punto),hay=k===v.vu&&a&&!ya;
   /* Lo que dijo se escribe igual que en el tablero; después salen sus puntos */
   const p=!ya?0:!pas&&v.ul?.t==='ver'&&i===v.vi-1?s1((d-.05)/TMP.letras):1,tx=ya?a?a[0]||'Otra respuesta':'Sin respuesta':'';
   if((e._t??'')!==tx){e._t=tx;llena(e,tx,cabe(tx.toUpperCase(),400,44,37,17))}escribe(e,p);
   cl(e,'ra'+(v.f==='c'&&va&&k===v.vu&&v.i===i?' va':'')+(hay?' hay':'')+(ya?' di':'')+(pu?a?.[1]?' si':' ce':ya&&p>=1?v.vp===i&&v.ul?.t!=='pun'?' es':' es su':''));set(e.children[2],pu?String(a?.[1]||0):'')}
  on(R.querySelector('.tapado'),'ve',v.vu===1&&(v.f==='l'||v.f==='c'));
  const tot=Q.van(v,d),tap=v.vu===1&&v.f!=='v';
  R._v=(R._v??0)+(tot-(R._v??0))*.2;if(Math.abs(tot-R._v)<.6)R._v=tot;set(R.children[2],tap?`<span>Faltan <b style="min-width:0">${Math.max(0,META-tot)}</b> puntos para ganar</span>`:`Total <b>${Math.round(R._v)}</b> de ${META}`);cl(R.children[2],'rt'+(tot>=META?' ya':''));
  const C=$('reloj');set(C,String(seg));cl(C,'pant'+(v.f==='c'&&va&&seg<=5?' poco':''));
  const cu=v.f==='c'&&n<v.ini?Math.ceil((v.ini-n)/1000):0;set($('cuenta'),cu>0&&cu<4?`<b>${cu}</b>`:'');
  if(v.f==='v'&&v.vp===5&&d>TMP.punto&&tot>=META&&!hechos.has('fx')){hechos.add('fx');if(d<TMP.punto+1.2)Fiesta.tira(3)}}

 const X_='<i><svg viewBox="0 0 100 100"><path d="M22 6 50 34 78 6 94 22 66 50 94 78 78 94 50 66 22 94 6 78 34 50 6 22Z" fill="#ff1f3d" stroke="#fffaf0" stroke-width="7" stroke-linejoin="round"/></svg></i>';
 function letreros(v,d,G){
  const N=p=>esc(Q.nom(S,v,p)),fn=k=>esc(FN()[k]);let g='',gc='',c='',ct='';
  if(S&&v.e){
   if(v.ul?.t==='no'&&v.e!=='cobra'&&d<TMP.tacha||v.e==='cobra'&&v.ul?.t==='no'&&d<1.2){const n=v.e==='robo'?3:v.ul.n||1;set($('equis'),X_.repeat(n));on($('equis'),'ve',1)}else if($('equis')._h){set($('equis'),'');on($('equis'),'ve',0)}
   if(v.e==='duelo'){ct='t'+(v.f==='gana'?v.tu:v.bz??0);c=v.f==='llama'?'':v.f==='lee'?'El primero que toque el botón contesta':v.f==='resp'?(v.ul?.t==='toca'&&d<2.6?`¡<b>${N(v.du[v.bz])}</b> tocó primero!`:`Contesta <b>${N(v.du[v.bz])}</b>`):`<b>${fn(v.tu)}</b>, ¿juegan o pasan?`;if(v.ul?.t==='si'&&d<2.2)c=c.startsWith('Contesta')?'':c}
   if(v.e==='juega'){ct='t'+v.tu;c=v.pe?`Contesta <b>${N(v.pe)}</b>`:'';if(v.ul?.t==='jp'&&d<2.4)c=v.ul.pasa?`¡Pasan! Les toca a <b>${fn(v.tu)}</b>`:`¡A jugar, <b>${fn(v.tu)}</b>!`}
   if(v.e==='robo'){ct='t'+v.tu;c=`A robar con una sola respuesta: <b>${fn(v.tu)}</b>`;if(d>TMP.tacha&&d<TMP.tacha+2.3){g=`Tres errores<b style="font-size:${cabeR(FN()[v.tu])}rem">¡A robar!</b>${fn(v.tu)}`;gc='t'+v.tu}}
   if(v.e==='cobra'){const a=Q.paga(v);if(d>a&&d<Q.faltan(v)+.1){g=`${v.ul?.todo?'¡Tablero completo!':v.ul?.robo===1?'¡Se robaron los puntos!':v.ul?.robo===0?'No se los pudieron robar':'Se llevan los puntos'}<b style="font-size:${cabeR(FN()[v.ga])}rem">${fn(v.ga)}</b>+${v.po} puntos`;gc='gana'}else if(d>Q.faltan(v)+.1){ct='t'+v.ga;c=`${v.po} puntos para <b>${fn(v.ga)}</b>`}if(d>a&&!hechos.has('fx')){hechos.add('fx');if(d<a+1.2&&!v.des)Fiesta.tira(v.ul?.todo||v.ul?.robo===1?2:1)}}
   if(v.e==='rap'){if(v.f==='elige')c='Escojan a dos personas';if(v.f==='v'&&v.vp===5&&d>TMP.punto+.9&&d<TMP.punto+5.5){const T=Q.total(v);if(T>=META){g='¡Ganaron el Dinero Rápido!<b>¡'+T+'!</b>'+fn(v.tu);gc='gana'}else if(v.vu){g=`Les faltaron ${META-T}<b>${T} puntos</b>¡Casi!`}}
    if(v.f==='c'&&v.ul?.t==='rep'&&d<1.6)c='¡Esa ya la dijeron! Otra'}
   if(v.e==='fin'&&!hechos.has('fx')&&d>.9){hechos.add('fx');if(d<3)Fiesta.tira(2)}}
  else if($('equis')._h){set($('equis'),'');on($('equis'),'ve',0)}
  if(v.e!=='rap'||v.f!=='c')set($('cuenta'),'');
  if(g)set($('grande'),g);cl($('grande'),(g?gc:($('grande')._gc||''))+(g?' ve':''));if(g)$('grande')._gc=gc;
  if(c)set($('cinta'),c);cl($('cinta'),(c?ct:($('cinta')._ct||''))+(c&&!g?' ve':''));if(c)$('cinta')._ct=ct;
  /* Nombres debajo o encima de cada persona, y lo que escribió quien contesta */
  const B=$('nombres'),L=G.filter(q=>q.o.n&&(q.o.ve||q.o.yo||q.o.bajo||q.o.lat)),D=S&&v.q?Q.dijo(S,v)[0]:null,di=D&&typeof D.v==='string'&&Q.pide(S,v).k==='di'?G.find(q=>q.k===D.p):null,k=L.map(q=>q.k+q.o.n+(q.o.yo?1:0)).join('|')+(di?'~'+D.v:'');
  if(B._k!==k){B._k=k;B.innerHTML=L.map(q=>{const an=q.o.an;if(!an||q.o.yo)return`<b class="${q.o.yo?'yo':''}">${esc(q.o.n)}</b>`;const la=Math.max(...q.o.n.split(' ').map(w=>w.length));return`<b class="ch" style="max-width:${an-4}px;font-size:${Math.max(13,Math.min(20,(an-18)/(la*.69))).toFixed(1)}px">${esc(q.o.n)}</b>`}).join('')+(di?`<q>${esc(D.v)}</q>`:'')}
  L.forEach((q,i)=>{const b=B.children[i],[x,y,a]=q.o.bajo||q.o.lat?donde(q.x+(q.o.lat||0)*.0,q.o.y,q.z+(q.o.bajo?.4:.2)):donde(q.x,q.y+2.0*q.e,q.z);b.style.transform=`translate(${x.toFixed(1)}px,${(q.o.lat?y-54:q.o.bajo?y+8:y-(q.o.yo?52:6)).toFixed(1)}px) translate(-50%,${q.o.an&&!q.o.yo?'-100%':'0'})`});
  if(di){const[x,y]=donde(di.x,di.y+2.1*di.e,di.z);B.lastChild.style.transform=`translate(${Math.min(1600,Math.max(320,x)).toFixed(1)}px,${(y-(di.o.yo&&!di.o.lat?128:84)).toFixed(1)}px) translateX(-50%)`}}
 const cabeR=s=>Math.min(14,190/Math.max(1,s.length+1)).toFixed(1);

 /* ---- Sonido: cada golpe pasa una sola vez, en su segundo. Si la pantalla se recarga a medias, los que ya pasaron no suenan ---- */
 const da=(k,d,en,...s)=>{if(d>=en&&!hechos.has(k)){hechos.add(k);if(d<en+1.7)suena(...s)}};
 function sonidos(v,d,T){
  const e=v.e,f=v.f,u=v.ul||{},D=TMP;
  if(e==='fam'){da('a',d,.2,'foro','entra',.6);da('b',d,.7,'foro','nombre',.5);da('c',d,3.9,'foro','nombre',.5)}
  if(e==='duelo'&&f==='llama'){da('a',d,.35,'foro','nombre',.6);da('b',d,1.25,'foro','sel',.8)}
  if(e==='duelo'&&f==='lee')da('a',d,.05,'foro','oferta',.55);
  if(u.t==='toca'){da('a',d,0,'nota',v.bz?660:880,.55);da('b',d,.13,'nota',v.bz?880:1175,.55)}
  if(u.t==='si'){da('ab',d,D.abre-.03,'acierto',D.letras);if(u.i===0&&e!=='cobra')da('ab2',d,D.abre+D.letras+.15,'foro','gana',.5)}
  if(u.t==='no')da('no',d,.02,'tache');
  if(u.t==='jp')da('jp',d,.1,'foro','sel',.8);
  if(e==='robo')da('ro',d,D.tacha,'foro','oferta',.8);
  if(e==='cobra'){const a=Q.paga(v);da('ca',d,a,'foro','caja',.9);da('ga',d,a+.25,'foro',u.todo||u.robo===1?'premio':'gana',.8);for(let k=v.ab.filter(x=>x[2]).length;k--;)da('r'+k,d,Q.faltan(v)+k*D.resto-.03,'acierto',D.corta,.5)}
  if(e==='rap'){
   if(f==='elige')da('a',d,.3,'foro','entra',.7);if(f==='l')da('a',d,.75,'foro','nombre',.6);
   if(f==='c'){const n=now(),q=Math.ceil((v.ini-n)/1000),s=Math.ceil((v.fin-n)/1000);
    if(q!==sonidos.q||v.ini!==sonidos.ini){if(q>0&&q<4)suena('nota',440,.5);if(q===0&&sonidos.q===1)suena('nota',880,.6);sonidos.q=q;sonidos.ini=v.ini}
    if(s!==sonidos.s){if(s===0&&sonidos.s===1)suena('tache');sonidos.s=s}
    /* El tictac: uno por segundo, y el doble de rápido en los últimos cinco */
    const m=Math.ceil((v.fin-n)/500);if(m!==sonidos.m){if(q<=0&&m>0&&(m%2===0||m<=10))suena('reloj',m<=10?m%2:m/2%2,m<=10);sonidos.m=m}
    if(u.t==='ra')da('a',d,0,'sello');if(u.t==='paso')da('a',d,0,'foro','poco',.6);if(u.t==='rep')da('a',d,0,'foro','mal',.7)}
   if(f==='v'&&u.t==='ver')v.ra[v.vu][v.vi-1]?da('a',d,.02,'acierto',D.letras,.7):da('a',d,.02,'sello');
   if(f==='v'&&u.t==='pun'){const a=v.ra[v.vu][v.vp-1],T2=Q.total(v),fin=v.vp===5;for(let i=0;i<3;i++)da('t'+i,d,.03+i*.2,'tic',520+i*130,.4);if(a?.[1]){da('b',d,D.punto,'acierto',.4)}else da('b',d,D.punto,'tache');if(fin&&T2>=META)da('m',d,D.punto+.3,'foro','mayor',.9);else if(fin&&v.vu)da('m',d,D.punto+.9,'foro','pierde',.7)}}
  if(e==='fin')da('a',d,.9,'foro','premio',.7);
  /* La música cambia con cada parte y se hace chiquita cuando algo se revela. En la espera se turnan dos */
  const esp=Math.floor((T-prende_)/252)%2?'sala2':'sala';let p=esp,m=.34;
  if(e==='fam')p='sala2';if(['duelo','juega','cobra'].includes(e))p='atriles';if(e==='robo'||e==='rap'&&f==='c')p='juego';if(e==='rap'&&f!=='c')p='paquete';if(e==='fin')p='paquete';
  if(u.t==='si'||u.t==='no')m=d<2.6?.12:.34;if(e==='cobra')m=d<6?.10:.32;if(e==='rap'&&f==='v')m=.14;if(e==='rap'&&f==='c')m=now()<v.ini?.08:.2;if(e==='fin')m=d<5?.10:.36;cama(m,p)}

 /* ---- Focos: se persiguen por grupo; de fiesta van más rápido ---- */
 let bri=null,fT=0;const brillo=()=>{if(bri)return bri;const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,252,230,1)');g.addColorStop(.26,'rgba(255,236,170,.95)');g.addColorStop(.36,'rgba(255,190,80,.42)');g.addColorStop(1,'rgba(255,160,40,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return bri=c};
 function focos(t,fiesta){const paso=fiesta?.09:.24;if(t-fT<paso)return;fT=t;const n=Math.floor(t/paso),f=sala==='rapido'?'rapido':sala==='vacio'?'vacio':'foro',L=FO[f]||[],C=[$('fq0').getContext('2d'),$('fq1').getContext('2d')];for(const c of C)c.clearRect(0,0,1920,1080);
  for(const[x,y,r,i,m]of L){if((fiesta?(i+n)%2:((i-n)%3+3)%3)!==0)continue;const s=r*10*3.4;C[m].drawImage(brillo(),x*10-s,y*10-s,2*s,2*s)}}

 /* ---- Cámara: qué parte del dibujo se ve en cada momento ---- */
 const TOMA={todo:[960,540,1],f0:[520,745,1.62],f1:[1400,745,1.62],duelo:[960,640,1.24],fin:[960,561,1.04]};
 function toma(v,d){if(!S||!v.e)return'todo';if(v.e==='fam')return d<.5?'todo':d<3.7?'f0':d<6.9?'f1':'todo';if(v.e==='duelo'&&v.f==='llama')return d<.7?'todo':'duelo';if(v.e==='fin')return'fin';return'todo'}
 function salaDe(v){return!S||Q.sinDir(S)||!v.e?'foro':v.e==='fin'?'vacio':v.e==='rap'&&v.f!=='elige'?'rapido':'foro'}
 let cambia=0;function cambiaSala(n){sala=n;const f=n!=='rapido';for(const e of document.querySelectorAll('.en-foro'))e.hidden=!f;for(const e of document.querySelectorAll('.en-rapido'))e.hidden=f;for(const e of document.querySelectorAll('.mesas'))e.hidden=n!=='foro';for(const k of['foro','rapido','vacio'])$('pl-'+k).hidden=k!==n;gente.clear();cuadro.salto=1;cam={x:960,y:540,z:1};fT=0;for(const c of['fq0','fq1'])$(c).getContext('2d').clearRect(0,0,1920,1080)}
 /* Corregir una respuesta o deshacer no repite el momento: se ve ya terminado */
 const va_=()=>{const v=Q.j(S);return[v,v.des||v.ul?.t==='corr'?99:v.t?Math.max(0,(now()-v.t)/1000):99]};
 /* Con la pestaña tapada el navegador deja de dibujar, pero los sonidos siguen */
 const oye=()=>{if(!listo||!S)return;const[v,d]=va_();if(v.x!==xx){xx=v.x;hechos.clear();if(v.des)hechos.add('fx')}sonidos(v,d,performance.now()/1000)};
 function cuadro(){
  if(!listo)return;const T=performance.now()/1000,dt=Math.min(.1,ult?T-ult:0);ult=T;const[v,d]=va_();
  if(v.x!==xx){xx=v.x;hechos.clear();if(v.des)hechos.add('fx');if(!v.e||v.f==='lee'||v.f==='l')Fiesta.para()}
  const q=salaDe(v);if(q!==sala&&!cambia){if(d>4||v.des||quieto)cambiaSala(q);else{cambia=1;const c=$('cortina');suena('foro','corte',.6);cl(c,'');void c.offsetWidth;cl(c,'va');setTimeout(()=>{cambiaSala(salaDe(Q.j(S)));setTimeout(()=>{cl(c,'');cambia=0},620)},560)}}
  const C=sala===q?TOMA[toma(v,d)]:TOMA.todo,k=1-Math.exp(-dt*3.4),tem=v.ul?.t==='no'&&d<.5?Math.sin(d*70)*13*(1-d/.5):0;cam.z+=(C[2]-cam.z)*k;const hx=960/cam.z,hy=540/cam.z;cam.x+=(C[0]-cam.x)*k;cam.y+=(C[1]-cam.y)*k;if(Math.abs(C[2]-cam.z)<.0006){cam.z=C[2]}
  const cx=Math.min(1920-hx,Math.max(hx,cam.x))+tem,cy=Math.min(1080-hy,Math.max(hy,cam.y)),K=fit()*cam.z,tr=`translate(${(innerWidth/2-cx*K).toFixed(2)}px,${(innerHeight/2-cy*K).toFixed(2)}px) scale(${K.toFixed(5)})`;if(cuadro.tr!==tr){cuadro.tr=tr;$('w').style.transform=$('w2').style.transform=tr}
  tablero(v,d);if(sala==='rapido')rapido(v,d);
  const G=mueve(lugares(v,d,T),dt,T);cuadro.salto=0;M.pinta(G,{x:cx,y:cy,k:K},innerWidth,innerHeight);letreros(v,d,G);if(S)sonidos(v,d,T);else cama(.34,'sala');
  focos(T,v.e==='cobra'&&d<5||v.e==='fin'||v.e==='rap'&&v.f==='v'&&v.vp===5&&Q.total(v)>=META);Fiesta.cuadro();fluidez(dt)}
 /* Si el aparato no alcanza, baja la definición antes que los cuadros */
 let len=0,nn=0;function fluidez(dt){if(performance.now()/1000-prende_<4||dt>.3)return;nn++;if(dt>.027)len++;if(nn>=70){if(len>42&&dpr>.75){dpr=Math.max(.75,dpr*.86);mide()}nn=len=0}}
 addEventListener('resize',mide);
 return{inicia(o){now=o.now;suena=o.suena;cama=o.cama;Fiesta.inicia($('fiesta'))},carga,prende(){listo=true;prende_=performance.now()/1000},prendido:()=>listo,cuadro,oye,lento(x){lento=x;mide()},ocupada:()=>!!S&&!!Q.j(S).e,portada(h){port=h},pinta(s,j,c=''){S=s;J=j||'';clave=c}}
})();
