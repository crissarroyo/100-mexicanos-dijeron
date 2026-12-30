"""Junta taller/preguntas-*.txt en preguntas.js y revisa que todo cuadre: python taller/preguntas.py
Un renglón por pregunta:  *Pregunta|Respuesta 34:otra forma,otra|Respuesta 20|...
El asterisco dice que también sirve para el Dinero Rápido. El número son los puntos: cuántos de cada cien la dirían. Son estimados, no salen de una encuesta."""
import glob,json,os,re,unicodedata,zlib
D=os.path.dirname(os.path.abspath(__file__));mal=[];P=[];ya={}
def nor(s):
    s=unicodedata.normalize('NFD',s.lower());s=''.join(c for c in s if not unicodedata.combining(c));return ' '.join(re.sub(r'[^a-z0-9 ]',' ',s).split())
for f in sorted(glob.glob(D+'/preguntas-*.txt')):
    for n,l in enumerate(open(f,encoding='utf8'),1):
        l=l.strip()
        if not l:continue
        t,*R=l.split('|');rap=t[0]=='*';t=t.lstrip('*');w='%s:%d %s'%(os.path.basename(f),n,t[:50]);L=[];vis={}
        if nor(t) in ya:mal.append(w+' REPETIDA')
        ya[nor(t)]=1
        for r in R:
            m=re.match(r'^(.+?) (\d+)(?::(.*))?$',r)
            if not m:mal.append(w+' no se entiende: '+r);continue
            a=[x.strip() for x in (m[3] or '').split(',') if x.strip()]
            for x in {nor(m[1])}|{nor(x) for x in a}:
                if vis.get(x,m[1])!=m[1]:mal.append(w+f' «{x}» en dos respuestas: {vis[x]} y {m[1]}')
                vis.setdefault(x,m[1])
            a=[x for x in dict.fromkeys(a) if nor(x)!=nor(m[1])];L.append([m[1],int(m[2])]+([a] if a else []))
            if len(m[1])>32:mal.append(w+' larga: '+m[1])
        L.sort(key=lambda r:-r[1]);s=sum(r[1] for r in L)
        if not 4<=len(L)<=8:mal.append(w+' tiene %d respuestas'%len(L))
        if not 85<=s<=100:mal.append(w+' suma %d'%s)
        if len(L)>1 and L[0][1]==L[1][1]:mal.append(w+' empate en el primer lugar')
        if len(t)>95:mal.append(w+' pregunta larga')
        q={'id':'%06x'%(zlib.crc32(nor(t).encode())&0xffffff),'t':t,'r':L}
        if rap:q['f']=1
        P.append(q)
if len({q['id'] for q in P})!=len(P):mal.append('ids repetidos')
open(D+'/../preguntas.js','w',encoding='utf8').write('/* Las preguntas y sus respuestas. Solo las carga el aparato de quien dirige. Se hace con taller/preguntas.py; no se edita a mano.\n   id, t: la pregunta, f: sirve para el Dinero Rápido, r: [respuesta, puntos, [otras formas de decirla]] */\nwindow.PREGUNTAS=[\n'+',\n'.join(json.dumps(q,ensure_ascii=False,separators=(',',':')) for q in P)+'\n];\nif(typeof module!=="undefined")module.exports=window.PREGUNTAS;\n')
print(len(P),'preguntas,',sum('f' in q for q in P),'para el Dinero Rápido,',sum(len(q['r']) for q in P),'respuestas');print('\n'.join(mal) or 'todo cuadra')
