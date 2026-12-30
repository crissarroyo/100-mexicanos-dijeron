/* Las personas del foro, en 3D y con fondo transparente, para ponerlas entre el foro dibujado y las mesas.
   La cámara es la misma de taller/foro.py: el punto (x, y, z) cae en el lugar exacto del dibujo.
   Se empaqueta con: npx esbuild monitos3d.src.js --bundle --minify --format=esm --outfile=../../monitos3d.js */
import * as T from 'three';
import{creaMonitos}from'./monitos.src.js';
const COMUN=`precision highp float;uniform float luz,foco;
vec3 tono(vec3 c){float x=min(c.r,min(c.g,c.b)),o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<.76)return c;float d=.24,n=1.-d*d/(p+d-.76);c*=n/p;float g=1.-1./(.15*(p-n)+1.);return mix(c,vec3(n),g);}
vec3 srgb(vec3 c){c=clamp(c,0.,1.);return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
vec3 lineal(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}
float azar(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec4 sal(vec3 c){return vec4(srgb(tono(c))+(azar(gl_FragCoord.xy)-.5)/255.,1.);}
`;
export async function crea(lienzo,{ver='1'}={}){
 const R=new T.WebGLRenderer({canvas:lienzo,antialias:true,alpha:true,powerPreference:'high-performance'});R.outputColorSpace=T.LinearSRGBColorSpace;R.setClearColor(0,0);
 const E=new T.Scene(),cam=new T.PerspectiveCamera(2*Math.atan(5.4/22)*180/Math.PI,16/9,1,60);cam.position.set(0,5.4,22);cam.lookAt(0,5.4,0);
 const mundo=await new T.TextureLoader().loadAsync('foro/mundo.webp?v='+ver);mundo.colorSpace=T.NoColorSpace;mundo.wrapS=T.RepeatWrapping;
 const M=creaMonitos({U:{luz:{value:1.08},foco:{value:0}},COMUN,lin:h=>new T.Color(h),mundo,sencillo:false});M.mallas.forEach(m=>{m.renderOrder=2;E.add(m)});
 /* La sombra de cada quien en el piso */
 const N=48,g=new T.InstancedBufferGeometry(),p=new T.PlaneGeometry(2,2).rotateX(-Math.PI/2);g.index=p.index;g.setAttribute('position',p.attributes.position);const at=new T.InstancedBufferAttribute(new Float32Array(N*4),4);g.setAttribute('m',at);g.instanceCount=0;
 const som=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'attribute vec4 m;varying vec2 q;varying float f;void main(){q=position.xz;f=clamp(1.-m.w*.45,.15,1.);gl_Position=projectionMatrix*viewMatrix*vec4(m.x+q.x*.62*(1.+m.w*.2),m.y+.01,m.z+q.y*.40,1.);}',fragmentShader:'precision highp float;varying vec2 q;varying float f;void main(){float r=length(q);gl_FragColor=vec4(.03,.01,.10,.62*f*smoothstep(1.,.1,r));}'}));som.frustumCulled=false;som.renderOrder=1;E.add(som);
 return{tamano(w,h,r){R.setPixelRatio(r);R.setSize(w,h,false)},
  /* G: [{a,x,y,z,e,giro,ap,la,fase,pier,braz,piso}]. c: qué parte del dibujo se ve: centro, y puntos de pantalla por punto de dibujo */
  pinta(G,c,w,h){let n=0;for(const q of G){if(q.piso===undefined||n>=N)continue;at.setXYZW(n++,q.x,q.piso,q.z,Math.max(0,q.y-q.piso))}g.instanceCount=n;at.needsUpdate=true;M.pinta(G);
   cam.setViewOffset(1920,1080,c.x-w/2/c.k,c.y-h/2/c.k,w/c.k,h/c.k);R.render(E,cam)}}}
