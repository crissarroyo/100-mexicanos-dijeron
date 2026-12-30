/* Bots: participantes que contestan solos, para probar sin gente. Bot.piensa dice qué contesta un bot en este paso y a qué hora de la base lo manda.
   Conocen las preguntas, pero a veces dicen algo que no está. Usa Q y TMP de datos.js y la lista de preguntas.js */
const Bot=(()=>{
 const uno=()=>azar(1e6)/1e6,entre=(a,b)=>a+(b-a)*uno();
 const busca=id=>(typeof window!=='undefined'?window.PREGUNTAS:PREGUNTAS).find(q=>q.id===id);
 /* Escoge una respuesta: mientras más puntos vale, más fácil es que se le ocurra */
 const una=L=>{let n=uno()*L.reduce((a,r)=>a+r[1],0);for(const r of L){n-=r[1];if(n<=0)return r}return L[0]};
 const dice=(q,no,tino)=>{const L=q.r.filter((r,i)=>!no(i));if(!L.length||uno()>tino){const P=typeof window!=='undefined'?window.PREGUNTAS:PREGUNTAS;return una(P[azar(P.length)].r)[0].toLowerCase()}const r=una(L),f=[r[0],...(r[2]||[])];return(uno()<.7?f[0]:f[azar(f.length)]).toLowerCase()};
 function piensa(S,v,p){
  const a=Q.pide(S,v),t=v.t||0,en=(x,y)=>t+entre(x,y)*1000;if(!a.L.includes(p))return null;
  if(a.k==='toca')return{r:1,at:en(2,5)};
  if(a.k==='jp')return{r:uno()<.85?'j':'p',at:en(3,5)};
  if(v.e==='rap'){const q=busca(v.qs[v.i].id),ya=v.vu?v.ra[0][v.i]?.[2]:-1;return{r:dice(q,i=>i===ya,.86),at:Math.max(t,v.ini)+entre(1.6,3.4)*1000}}
  const q=busca(v.q.id),tar=v.ul?.t==='si'?1.6:v.ul?.t==='no'?1.8:0;
  return{r:dice(q,i=>!!v.ab[i],v.e==='robo'?.5:.74),at:v.e==='robo'?en(5,11):en(2.4+tar,5+tar)}}
 return{piensa}
})();
if(typeof module!=='undefined')module.exports={Bot};
