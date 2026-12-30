"""Dibuja el foro: python foro.py CUAL SALIDA.png FUENTE.ttf [muestras] [ancho]
CUAL: vacio (sin mesas, para la espera y el final), foro (con mesas y botones), mascara (qué parte tapa a las personas), rapido (Dinero Rápido), logo, icono.
La cámara ve de frente: en el plano y=0 cada unidad mide 100 puntos de una pantalla de 1920x1080. x=0 es el centro y z=0 el borde de abajo."""
import sys,os
CUAL,SALE,F_=sys.argv[1:4];MU=int(sys.argv[4]) if len(sys.argv)>4 else 48;AN=int(sys.argv[5]) if len(sys.argv)>5 else 1920
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'figuras.py')).read())
COL.update(rosao='#a80d42',turqo='#0a7f7c',verde='#3fae2a',azul='#2f7bff',pant='#0d0b33',oroo='#d98a00')
PISO=1.05
def ondas(nombre,y,x0,x1,z0,z1,c,am=.16,fr=5.2,n=420):
    v=[];f=[]
    for i in range(n+1):
        x=x0+(x1-x0)*i/n
        for z in(z0,(z0+z1)/2,z1):v.append((x,y+am*math.sin(x*fr)+am*.44*math.sin(x*fr*2.17+1),z))
    for i in range(n):
        for j in range(2):f.append((i*3+j,i*3+3+j,i*3+4+j,i*3+1+j))
    me=bpy.data.meshes.new(nombre);me.from_pydata(v,[],f);o=bpy.data.objects.new(nombre,me);S.collection.objects.link(o)
    for p in me.polygons:p.use_smooth=True
    return reg(o,nombre,mat(nombre,col=c,rug=.85))
def papel(x,z,y,w,h,c,k,g=0):
    """Papel picado: hoja con la orilla en picos y dibujo calado"""
    n=5;b=[(-w/2,0),(w/2,0),(w/2,-h)]
    for i in range(n):
        a=w/2-w*i/n;b+=[(a-w/n*.25,-h-.10),(a-w/n*.5,-h-.14),(a-w/n*.75,-h-.10),(a-w/n,-h)]
    H=[];cz=-h*.50;R=lambda r,cx,cy,n=20:circ(r,cx,cy,n);rom=lambda cx,cy,a,b_:[(cx-a,cy),(cx,cy+b_),(cx+a,cy),(cx,cy-b_)]
    if k%3==0: # flor
        H+=[R(.085,0,cz)]+[[(math.cos(a)*(.23+.12*math.cos(t))-math.sin(a)*.075*math.sin(t),cz+math.sin(a)*(.23+.12*math.cos(t))+math.cos(a)*.075*math.sin(t)) for t in [2*pi*q/14 for q in range(14)]] for a in [2*pi*q/8 for q in range(8)]]
    elif k%3==1: # estrella y rombos
        H+=[[(math.sin(pi*q/8)*(.34 if q%2==0 else .15),cz+math.cos(pi*q/8)*(.34 if q%2==0 else .15)) for q in range(16)]]
    else: # corazón
        H+=[[(.021*16*math.sin(t)**3,cz+.02+.021*(13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t))) for t in [2*pi*q/40 for q in range(40)]]]
    for s in(-1,1):
        H+=[rom(s*w*.40,cz+h*.22,.05,.09),rom(s*w*.40,cz-h*.22,.05,.09),rom(s*w*.40,cz,.05,.09)]
    H+=[R(.045,w*(i-2)/6.2,-h*.90,12) for i in range(5)]+[R(.04,w*(i-2)/6.2,-h*.10,12) for i in range(5)]
    o=placa('pp%.2f%.2f%.1f'%(x,z,y),[b]+[q for q in H],mat(c,rug=.7),g=.012,bis=.003,pos=(x,y,z));o.rotation_euler=(pi/2+.02*math.sin(x*3),g,.10*math.sin(x*2.1));return o
def tira(y,z,x0,x1,com,w,h,paso,ci):
    """Cordel con papel picado colgado. com: cuánto se cuelga en medio"""
    CC=['rosa','oro','turq','naranja','violeta','verde','azul'];n=int((x1-x0)/paso)
    pz=lambda x:z-com*(1-((2*(x-x0)/(x1-x0))-1)**2)
    cu=bpy.data.curves.new('hilo','CURVE');cu.dimensions='3D';cu.bevel_depth=.018;s=cu.splines.new('POLY');s.points.add(40)
    for i,q in enumerate(s.points):x=x0+(x1-x0)*i/40;q.co=(x,y,pz(x),1)
    o=bpy.data.objects.new('hilo%.1f'%y,cu);S.collection.objects.link(o);reg(malla(o),'hilo%.1f'%y,mat('blanco'))
    for i in range(n):
        x=x0+(i+.5)*(x1-x0)/n;pe=(pz(x+.1)-pz(x-.1))/.2;papel(x,pz(x),y-.02,w,h,CC[(i+ci)%7],i+ci,-math.atan(pe))
def base(c1='#ff2f86',c2='#8a3dff'):
    ondas('fondo',5.4,-17,17,-1,15,'#2a1a7a')
    torno('piso',[(26,0),(10.6,0),(.001,0)],mat('piso',rug=.28),seg=128,pos=(0,1.2,PISO-.004))
    for i,(a,b,c) in enumerate([(10.2,10.9,'oro'),(8.2,8.7,'rosa'),(6.6,6.9,'turq'),(4.6,4.75,'naranja')]):torno('an%d'%i,[(b,.0),(a,.0)],mat(c,rug=.3),seg=160,pos=(0,1.2,PISO+.004*i))
    for i,x in enumerate((-12,-9.2,-6.2,-3.1,0,3.1,6.2,9.2,12)):area('col%d'%i,(x,4.55,PISO+.1),(x,5.2,8),520,.7,c1 if i%2 else c2,ap=1.7)
    area('clave',(-6,-15,13),(0,0,4.6),2600,3.2,'#fff6ea');area('relleno',(8,-16,7),(0,0,5),620,6,'#cfdcff');area('techo',(0,-3.5,14.5),(0,0,5),900,7,'#fff0dc',tamy=1.5)
    S.world=bpy.data.worlds.new('w');S.world.use_nodes=True;q=S.world.node_tree.nodes['Background'];q.inputs[0].default_value=(.10,.12,.30,1);q.inputs[1].default_value=.4
def marco(n,x,z,w,h,c,r=.34,y=0,g=.55,foc=True,gr=.17):
    """Pantalla con marco de color, filo dorado y focos"""
    placa(n+'0',[caja(x,z,w+.62,h+.62,r+.16)],mat('tinta'),g=.24,bis=.05,pos=(0,y+.34,0))
    placa(n+'1',[caja(x,z,w+.40,h+.40,r+.06),caja(x,z,w,h,r-.12)],mat(c,rug=.38),g=g,bis=.05,pos=(0,y+.05,0),res=3)
    placa(n+'2',[caja(x,z,w+.02,h+.02,r-.11),caja(x,z,w-.12,h-.12,r-.16)],mat('oro',rug=.3),g=.10,bis=.02,pos=(0,y-.10,0))
    placa(n+'3',[caja(x,z,w+.04,h+.04,r-.1)],mat('pant',rug=.5),g=.05,bis=.01,pos=(0,y+.16,0))
    if foc:bul(caja(x,z,w+.21,h+.21,r),.30,y-.26,.052,n)
def cien(x,z,tam,y=0,ry=0):
    """El número 100 del logo, dorado y con volumen"""
    letra('c0','100',mat('tinta'),tam,g=.14,bis=.03,pos=(x,y+.02,z),ry=ry,gordo=tam*.045,res=3,esp=.94)
    letra('c1','100',mat('canto',col='#c25a00',rug=.4),tam,g=tam*.16,bis=.02,pos=(x,y-tam*.085,z),ry=ry,gordo=tam*.010,esp=.94)
    return letra('c2','100',mat('oro',rug=.26),tam,g=tam*.07,bis=tam*.026,pos=(x,y-tam*.18,z),ry=ry,res=5,esp=.94)
def logo(cx=0,cz=5.4,y=0):
    """Letrero: el 100 dorado a la izquierda y las palabras sobre el tablero crema; un banderín de papel picado por debajo"""
    w,h=9.3,3.0;X=cx+1.75
    placa('l0',[caja(X,cz,w+.5,h+.5,.55)],mat('tinta'),g=.24,bis=.05,pos=(0,y+.2,0));placa('l1',[caja(X,cz,w,h,.38)],mat('blanco'),g=.18,bis=.04,pos=(0,y,0))
    letra('lm','MEXICANOS',mat('rosa',rug=.35),1.40,g=.28,bis=.034,pos=(cx+2.95,y-.19,cz+.62),esp=1.0);letra('ld','DIJERON',mat('violeta',rug=.35),1.62,g=.28,bis=.034,pos=(cx+2.95,y-.19,cz-.62),esp=1.04)
    cien(cx-3.45,cz+.02,4.5,y-.15,ry=math.radians(-5))
    for i,q in enumerate(camino(caja(X,cz,w+.26,h+.26,.46),.35)):
        if q.x>cx-.35:FOCOS.append((q.x,y+.06,q.y,.068,'let',i))
def tablero():
    marco('p',0,9.76,11.0,1.30,'violeta',.34)                       # arriba: la pregunta
    marco('t',0,6.10,11.0,4.90,'oro',.42)                          # las respuestas
    for s in(-1,1):placa('po%d'%s,[caja(s*4.6,8.8,.34,.9,.06)],mat('tinta'),g=.4,bis=.03,pos=(0,.5,0))
    for s,c in((-1,'rosa'),(1,'turq')):marco('f%d'%s,s*7.72,6.55,2.95,3.40,c,.40,y=.2)
    for s in(-1,1):placa('pf%d'%s,[caja(s*7.72,2.8,.5,4,.08)],mat('tinta'),g=.4,bis=.03,pos=(0,.8,0))
    tira(3.4,11.75,-11.6,0,1.15,1.16,1.22,1.24,0);tira(3.4,11.75,0,11.6,1.15,1.16,1.22,1.24,3)
    tira(1.9,9.9,-11.2,-5.6,.55,.86,.92,.95,2);tira(1.9,9.9,5.6,11.2,.55,.86,.92,.95,5)
MESAS=[]
def mesas():
    a=set(o.name for o in S.collection.objects);nf=len(FOCOS)
    for s,c,co in((-1,'rosa','rosao'),(1,'turq','turqo')):
        x=s*5.9;y=-1.7
        placa('m0%d'%s,[caja(x,PISO+.62,5.9,1.24,.12)],mat(c,rug=.4),g=.5,bis=.06,pos=(0,y+.1,0),res=3)
        for i in range(5):placa('mr%d%d'%(s,i),[red([(x+(i-2)*1.12-.34,PISO+.60),(x+(i-2)*1.12,PISO+1.02),(x+(i-2)*1.12+.34,PISO+.60),(x+(i-2)*1.12,PISO+.18)],.04)],mat('oro' if i%2==0 else 'blanco',rug=.35),g=.08,bis=.02,pos=(0,y-.20,0))
        for i in range(4):placa('mq%d%d'%(s,i),[red([(x+(i-1.5)*1.12-.13,PISO+.60),(x+(i-1.5)*1.12,PISO+.76),(x+(i-1.5)*1.12+.13,PISO+.60),(x+(i-1.5)*1.12,PISO+.44)],.02)],mat(co,rug=.4),g=.06,bis=.015,pos=(0,y-.19,0))
        placa('mt%d'%s,[caja(x,PISO+1.30,6.2,.17,.07)],mat('blanco',rug=.25),g=1.1,bis=.05,pos=(0,y+.1,0))
        placa('mb%d'%s,[caja(x,PISO+.06,6.05,.14,.05)],mat('oro',rug=.3),g=.62,bis=.03,pos=(0,y+.1,0))
        bul([(x-2.95,PISO+1.13),(x+2.95,PISO+1.13)],.30,y-.18,.05,'me%d'%s,False)
    # en medio: el duelo, con un botón por familia
    y=-1.0
    torno('d0',[(.82,0),(.82,.10),(.70,.18),(.56,.30),(.52,.80),(.60,1.02),(.86,1.10)],mat('violeta',rug=.35),pos=(0,y,PISO));torno('d1',[(.86,1.08),(.98,1.10),(1.0,1.14),(1.0,1.26),(.97,1.29),(.9,1.30)],mat('oro',rug=.3),pos=(0,y,PISO));torno('d2',[(.93,1.27),(.93,1.30),(.001,1.30)],mat('blanco',rug=.2),pos=(0,y,PISO))
    for s,c in((-1,'rosa'),(1,'turq')):
        torno('b0%d'%s,[(.33,1.29),(.33,1.36),(.29,1.39),(.001,1.39)],mat('tinta',rug=.3),seg=64,pos=(s*.44,y-.08,PISO));torno('b1%d'%s,[(.26,1.38),(.26,1.46),(.22,1.53),(.13,1.57),(.001,1.585)],mat(c,rug=.18),seg=64,pos=(s*.44,y-.08,PISO))
    for i in range(24):
        q=2*pi*i/24
        if math.cos(q)>-.1:FOCOS.append((1.0*math.sin(q),y-1.0*math.cos(q),PISO+1.20,.045,'du',i))
    return a,nf
def rapido():
    base('#ff8a1f','#e8175d')
    marco('t',0,5.35,12.6,6.5,'oro',.42);marco('r',7.95,9.05,1.9,1.5,'rosa',.4,y=-.1)
    letrero([('DINERO','rosa'),('RÁPIDO','violeta')],-1.0,9.72)
    pedestal(-8.0,2.0,1.12,'rosa');pedestal(8.0,2.0,1.12,'turq')
    tira(3.4,11.9,-11.6,0,1.0,1.16,1.22,1.24,1);tira(3.4,11.9,0,11.6,1.0,1.16,1.22,1.24,4)
antes=None
if CUAL in('vacio','foro','mascara'):
    base();tablero()
    if CUAL!='vacio':antes,nf=mesas()
elif CUAL=='rapido':rapido()
elif CUAL=='logo':logo()
elif CUAL=='icono':
    placa('i0',[caja(0,5.4,9.4,9.4,2.2)],mat('rosa',rug=.4),g=.4,bis=.1,pos=(0,.6,0));cien(0,5.4,6.6,0)
fl=len(FOCOS)
for k,(x,y,z,r,g,i) in enumerate(FOCOS):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,radius=r,location=(x,y,z));o=C.object;o.name='fq%d'%k;o.data.materials.append(mat('foquito',.9,'#ffb84d'))
    if antes is not None and k<nf:antes.add(o.name)
import json
json.dump([[round(96+10*x*D/(D+y),2),round(108-10*(5.4+(z-5.4)*D/(D+y)),2),round(10*r*D/(D+y),2),i,1 if antes is not None and k>=nf else 0] for k,(x,y,z,r,g,i) in enumerate(FOCOS)],open(os.path.splitext(SALE)[0]+'.json','w'),separators=(',',':'))
S.render.engine='CYCLES';cy=S.cycles;cy.device='CPU';cy.max_bounces=6;cy.diffuse_bounces=3;cy.sample_clamp_indirect=6;cy.use_denoising=True;cy.samples=MU;S.view_settings.view_transform='Khronos PBR Neutral'
if CUAL in('logo','icono'):
    S.render.film_transparent=True;area('c',(-4,-14,13),(0,0,5.4),1700,2.4,'#fff6ea');area('r',(8,-14,5),(0,0,5.4),500,6,'#cfdcff');S.world=bpy.data.worlds.new('w');S.world.use_nodes=True;q=S.world.node_tree.nodes['Background'];q.inputs[0].default_value=(.55,.50,.75,1);q.inputs[1].default_value=.55
if CUAL=='mascara':
    S.render.film_transparent=True;cy.samples=16;cy.use_denoising=False;cy.max_bounces=0
    for o in S.collection.objects:
        if o.type=='MESH' and o.name in antes:o.hide_render=True
camara((0,-22,5.4),(0,0,5.4),math.degrees(2*math.atan(5.4/22)));S.camera.data.clip_end=200
S.render.resolution_x,S.render.resolution_y=AN,AN*9//16;S.render.filepath=SALE;bpy.ops.render.render(write_still=True)
