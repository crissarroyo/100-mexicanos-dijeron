/* Sonidos del foro: efectos y música de fondo que se repite, sin voces. Se bajan completos antes de usarse */
function hazSonido(ac){
 const sal=ac.createDynamicsCompressor(),tot=ac.createGain(),fx=ac.createGain(),mus=ac.createGain();let conMu=1;
 sal.threshold.value=-14;sal.ratio.value=5;fx.connect(tot);mus.connect(tot);tot.connect(sal);
 /* Tope: nada truena en las bocinas aunque se junten varios golpes */
 const tope=ac.createDynamicsCompressor(),fin=ac.createGain();tope.threshold.value=-5;tope.knee.value=0;tope.ratio.value=20;tope.attack.value=.001;tope.release.value=.08;fin.gain.value=.8;sal.connect(tope);tope.connect(fin);fin.connect(ac.destination);
 const T=()=>ac.currentTime+.01,rb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);{const d=rb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
 const nota=(f,t,d,v,a)=>{const s=ac.createOscillator(),g=ac.createGain();s.type='triangle';s.frequency.setValueAtTime(f,t);if(a)s.frequency.exponentialRampToValueAtTime(a,t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.004);g.gain.exponentialRampToValueAtTime(.0004,t+d);s.connect(g);g.connect(fx);s.start(t);s.stop(t+d+.03)};
 const campo=(f,t,d,v)=>{const s=ac.createOscillator(),g=ac.createGain();s.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.003);g.gain.exponentialRampToValueAtTime(.0004,t+d);s.connect(g);g.connect(fx);s.start(t);s.stop(t+d+.02)};
 const agacha=(t,d)=>{mus.gain.cancelScheduledValues(t);mus.gain.setTargetAtTime(conMu*.22,t,.03);mus.gain.setTargetAtTime(conMu,t+d,.4)};
 const ruido=(t,d,v,f)=>{const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=rb;s.loop=true;b.type='bandpass';b.frequency.setValueAtTime(f,t);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.003);g.gain.exponentialRampToValueAtTime(.0004,t+d);s.connect(b);b.connect(g);g.connect(fx);s.start(t,Math.random()*.8);s.stop(t+d+.03)};
 /* Golpes y fanfarrias: se bajan al principio */
 const LISTA=['entra','nombre','sel','bien','mal','oferta','poco','gana','premio','mayor','corte','pierde','caja','chicharra'];
 /* Música compuesta para el juego (taller/sonido/musica.py): cuánto dura la vuelta de cada pista. El archivo trae .1 s de más de cada lado */
 const DUR={sala:125.902,sala2:132.414,atriles:108.679,juego:116.364,paquete:110.769},bajo={},suena={};
 const trae=n=>bajo[n]??=fetch('sonidos/'+n+'.mp3?v=1').then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()}).then(b=>ac.decodeAudioData(b)).catch(()=>{delete bajo[n];return null});
 const nace=(b,v,g,lazo,en=0,r=1)=>{const s=ac.createBufferSource(),k=ac.createGain();s.buffer=b;s.playbackRate.value=r;if(lazo){s.loop=true;s.loopStart=.1;s.loopEnd=Math.min(b.duration,.1+lazo);en=.1}k.gain.value=v;s.connect(k);k.connect(g);s.start(ac.currentTime+.01,en);return{s,k}};
 /* Las pistas pesan: en memoria solo se guardan las dos más recientes */
 let usadas=[];const usa=n=>{usadas=[n,...usadas.filter(x=>x!==n)];for(const x of usadas.splice(2))delete bajo[x]};
 return{ac,
  foroTrae:()=>LISTA.reduce((p,n)=>p.then(()=>trae(n)),Promise.resolve()),
  /* Un golpe. Si tardó en bajar, entra en el segundo que le toca */
  foro(n,v=1,en=0,r=1){const t=performance.now();trae(n).then(b=>{const q=en+(performance.now()-t)/1000;if(!b||q-en>1.5||q>=b.duration)return;nace(b,v,fx,0,q-en<.06?en:q,r)})},
  /* Música de fondo: una a la vez, y cambia de volumen sin cortes */
  cama(n,v){for(const k in suena)if(k!==n||!v){const x=suena[k];delete suena[k];x.no=1;if(x.k){x.k.gain.setTargetAtTime(0,ac.currentTime,.3);x.s.stop(ac.currentTime+1.8)}}if(!n||!v)return;const x=suena[n];if(x){if(x.v!==v){x.v=v;x.k?.gain.setTargetAtTime(v,ac.currentTime,.35)}return}const y=suena[n]={v};usa(n);trae(n).then(b=>{if(!b||y.no)return;Object.assign(y,nace(b,.0001,mus,DUR[n]));y.k.gain.setTargetAtTime(y.v,ac.currentTime,.6)})},
  tic(f,v=.3){const t=T();nota(f,t,.07,v,f*.7);ruido(t,.025,v*.6,4200)},
 /* Acierto: una corrida de notas que sube, tipo arpa, mientras se escribe la respuesta, y se queda sonando al final (la escogió Criss); d es cuánto tarda en escribirse. Tache: chicharra grave. Los dos bajan la música un momento para que se oigan bien */
  acierto(d=.65,v=1){const t=T(),E=[659.3,784,880,1046.5,1174.7,1318.5,1568,1760,2093,2349],n=Math.min(10,Math.max(5,Math.round(d/.065))),p=d/n,k=.12*v;agacha(t,d+.9);
   for(let j=0;j<n;j++){const f=E[10-n+j],x=t+j*p;campo(f,x,.7,k);campo(f*2,x,.7,k*.2)}
   /* La última sigue subiendo y se queda; las otras dos la acompañan bajito. Nunca cae a una nota más grave */
   for(const[f,a]of[[2637,1.05],[2093,.5],[1568,.35]])for(const[m,z]of[[1,1],[2,.2]])campo(f*m,t+d,1.5,k*a*z)},
  tache(){const t=T();agacha(t,1.4);const g=ac.createGain(),b=ac.createBiquadFilter();b.type='lowpass';b.frequency.value=1500;b.Q.value=.8;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.3,t+.012);g.gain.setValueAtTime(.3,t+.72);g.gain.linearRampToValueAtTime(0,t+.86);for(const f of[92,97.5,184,138.5]){const s=ac.createOscillator();s.type=f>150?'square':'sawtooth';s.frequency.value=f;s.connect(b);s.start(t);s.stop(t+.9)}b.connect(g);g.connect(fx)},
  /* Tictac del reloj: dos golpes de madera que se turnan */
  reloj(a,fuerte){const t=T(),v=fuerte?2.6:1.9;ruido(t,.05,v,a?2900:2100);campo(a?1480:1050,t,.13,v*.8);campo(a?2960:2100,t,.06,v*.35)},
  sello(){const t=T();ruido(t,.05,.5,1700);nota(520,t,.1,.3,780)},
  nota(f,v=.3){const t=T();nota(f,t,.26,v,f*1.005);nota(f*2,t+.01,.12,v*.3)},
  musica(on){conMu=on?1:0;mus.gain.cancelScheduledValues(ac.currentTime);mus.gain.setTargetAtTime(conMu,ac.currentTime,.2)},efectos(on){fx.gain.setTargetAtTime(on?1:0,ac.currentTime,.05);},volumen(v){tot.gain.setTargetAtTime(v,ac.currentTime,.03);},
  suenan:()=>Object.keys(suena)};
}
