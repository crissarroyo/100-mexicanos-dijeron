"""Herramientas para dibujar el foro en Blender: placas, letras, cuerpos redondos, focos y luces"""
import bpy,sys,math,json,os
from mathutils import Vector
FTE=sys.argv[3]
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene;C=bpy.context
pi=math.pi
def lin(h):
    h=h.lstrip('#');v=[int(h[i:i+2],16)/255 for i in(0,2,4)]
    return[(c/12.92 if c<=.04045 else((c+.055)/1.055)**2.4)for c in v]
COL=dict(noche='#1b1a5e',piso='#17165a',oro='#ffb515',blanco='#fffaf2',rosa='#e8175d',telon='#c40d4a',turq='#0fb9b4',naranja='#ff6b1a',violeta='#6a35e0',ciclo='#1f6fe0',tinta='#1d1456',negro='#0b0a22',canto='#c25a00')
M={}
def mat(n,luz=0,col=None,rug=.55,met=0):
    k=n+(str(luz) if luz else '')
    if k in M:return M[k]
    m=bpy.data.materials.new(k);m.use_nodes=True;t=m.node_tree;b=t.nodes.get('Principled BSDF')
    c=lin(col or COL[n]);b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=rug;b.inputs['Metallic'].default_value=met
    if luz:b.inputs['Emission Color'].default_value=(*c,1);b.inputs['Emission Strength'].default_value=luz
    m['c']=n;M[k]=m;return m
OB=[]   # lo que lleva luz calculada
def reg(o,n,m,horno=True):
    o.name=n;o.data.materials.clear();o.data.materials.append(m)
    if horno:OB.append(o)
    return o
def malla(o):
    for x in C.selected_objects:x.select_set(False)
    o.select_set(True);C.view_layer.objects.active=o;bpy.ops.object.convert(target='MESH');return C.view_layer.objects.active
def placa(n,tr,m,g=.1,bis=.02,pos=(0,0,0),rz=0,horno=True,cierra=True,res=2):
    """Figura plana recortada con grueso g y orilla redondeada. tr: trazos [(x,z)...], el primero es el contorno y los demás, huecos"""
    cu=bpy.data.curves.new(n,'CURVE');cu.dimensions='2D';cu.fill_mode='BOTH';cu.extrude=max(.001,g/2-bis);cu.bevel_depth=bis;cu.bevel_resolution=res
    for p in tr:
        s=cu.splines.new('POLY');s.points.add(len(p)-1)
        for q,(x,z) in zip(s.points,p):q.co=(x,z,0,1)
        s.use_cyclic_u=True
    o=bpy.data.objects.new(n,cu);S.collection.objects.link(o);o.rotation_euler=(pi/2,0,rz);o.location=pos
    return reg(malla(o),n,m,horno)
def letra(n,t,m,tam,g=.08,bis=.012,pos=(0,0,0),rz=0,ry=0,esp=1,horno=True,gordo=0,res=2,al='CENTER'):
    f=bpy.data.fonts.get('M') or bpy.data.fonts.load(FTE);f.name='M'
    cu=bpy.data.curves.new(n,'FONT');cu.body=t;cu.font=f;cu.size=tam;cu.align_x=al;cu.align_y='CENTER';cu.extrude=max(.001,g/2-bis);cu.bevel_depth=bis;cu.bevel_resolution=res;cu.offset=gordo;cu.space_character=esp;cu.resolution_u=6
    o=bpy.data.objects.new(n,cu);S.collection.objects.link(o);o.rotation_euler=(pi/2,ry,rz);o.location=pos
    return reg(malla(o),n,m,horno)
def dolar(n,tam,x,y,z,ry=0,orilla=True):
    """El signo de pesos del logo, con volumen: cara dorada, canto oscuro y orilla. y: el frente del respaldo; ry: qué tanto se ladea"""
    if orilla:letra(n+'0','$',mat('tinta'),tam,g=.12,bis=.03,pos=(x,y+.02,z),ry=ry,gordo=tam*.050,res=3)
    letra(n+'1','$',mat('canto',col='#c25a00',rug=.4),tam,g=tam*.17,bis=.02,pos=(x,y-tam*.085,z),ry=ry,gordo=tam*.012)
    return letra(n+'2','$',mat('oro',rug=.26),tam,g=tam*.075,bis=tam*.030,pos=(x,y-tam*.185,z),ry=ry,res=5)
TORNOS={}
def torno(n,perf,m,seg=144,pos=(0,0,0),horno=True,liso=True):
    v=[];f=[];k=len(perf);TORNOS[n]=perf
    for i in range(seg):
        a=2*pi*i/seg
        for r,z in perf:v.append((r*math.sin(a),-r*math.cos(a),z))
    for i in range(seg):
        j=(i+1)%seg
        for q in range(k-1):f.append((i*k+q,j*k+q,j*k+q+1,i*k+q+1))
    me=bpy.data.meshes.new(n);me.from_pydata(v,[],f);me.validate();o=bpy.data.objects.new(n,me);S.collection.objects.link(o);o.location=pos
    C.view_layer.objects.active=o
    for x in C.selected_objects:x.select_set(False)
    o.select_set(True);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.remove_doubles(threshold=.0002);bpy.ops.object.mode_set(mode='OBJECT')
    if liso:bpy.ops.object.shade_smooth_by_angle(angle=.6)
    return reg(o,n,m,horno)
def circ(r,cx=0,cz=0,n=48):return[(cx+r*math.cos(2*pi*i/n),cz+r*math.sin(2*pi*i/n))for i in range(n)]
def red(p,r,n=6):
    """Redondea las esquinas de un trazo"""
    q=[];L=len(p)
    for i in range(L):
        a,b,c=Vector(p[i-1]),Vector(p[i]),Vector(p[(i+1)%L]);u=(a-b);w=(c-b);k=min(r,u.length*.49,w.length*.49);A=b+u.normalized()*k;B=b+w.normalized()*k
        for t in range(n+1):
            t/=n;q.append(tuple(A*(1-t)**2+b*2*t*(1-t)+B*t*t))
    return q
def etiq(w,h,ch,r=.12):  # etiqueta de precio parada: arriba con las esquinas cortadas
    return red([(-w/2,0),(w/2,0),(w/2,h-ch),(w/2-ch*.86,h),(-w/2+ch*.86,h),(-w/2,h-ch)],r)
FOCOS=[] # (x,y,z,radio,grupo,orden)
def camino(p,paso,cierra=True):
    p=[Vector(q)for q in p];p=p+[p[0]] if cierra else p;L=sum((b-a).length for a,b in zip(p,p[1:]));n=max(1,round(L/paso));d=L/n;r=[];ac=0;sig=0
    for a,b in zip(p,p[1:]):
        l=(b-a).length
        while sig<=ac+l+1e-6 and len(r)<n+(0 if cierra else 1):r.append(a+(b-a)*((sig-ac)/l if l else 0));sig+=d
        ac+=l
    return r

def area(n,pos,a,w,tam,col,forma='DISK',tamy=None,ap=pi):
    l=bpy.data.lights.new(n,'AREA');l.energy=w;l.shape='RECTANGLE' if tamy else forma;l.size=tam
    if tamy:l.size_y=tamy
    l.color=lin(col);l.spread=ap;o=bpy.data.objects.new(n,l);S.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector(a)-Vector(pos)).to_track_quat('-Z','Y').to_euler();return o
def foco(n,pos,a,w,ang,col,mez=.5,r=.25):
    l=bpy.data.lights.new(n,'SPOT');l.energy=w;l.spot_size=math.radians(ang);l.spot_blend=mez;l.shadow_soft_size=r;l.color=lin(col);o=bpy.data.objects.new(n,l);S.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector(a)-Vector(pos)).to_track_quat('-Z','Y').to_euler();return o
import mathutils
def camara(pos,a,fov):
    c=bpy.data.cameras.new('c');c.sensor_fit='VERTICAL';c.angle=math.radians(fov);o=bpy.data.objects.new('c',c);S.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector(a)-Vector(pos)).to_track_quat('-Z','Y').to_euler();S.camera=o
def pon_focos():
    for x,y,z,r,g,i in FOCOS:
        me=bpy.data.meshes.get('foco'+g)
        if not me:
            bpy.ops.mesh.primitive_uv_sphere_add(segments=10,ring_count=6,radius=r);o=C.object;me=o.data;me.name='foco'+g;me.materials.append(mat('blanco',7,'#ffe9b0'));o.location=(x,y,z)
        else:o=bpy.data.objects.new('f',me);S.collection.objects.link(o);o.location=(x,y,z)
D=22.
def bul(p,paso,y,r=.055,g='x',cierra=True):
    for i,q in enumerate(camino(p,paso,cierra)):FOCOS.append((q.x,y,q.y,r,g,i))
def caja(x,z,w,h,r=.15):return red([(x-w/2,z-h/2),(x+w/2,z-h/2),(x+w/2,z+h/2),(x-w/2,z+h/2)],r)
def pedestal(x,z,r,col='rosa',y=0.,s=1):
    """Pedestal redondo. z: altura de la tapa"""
    b=1.05;h=z-b
    torno('pe%s'%x,[(r*1.04,0),(r*1.04,.08),(r*.96,.14),(r*.80,.24),(r*.76,max(.3,h-.42)),(r*.9,h-.30)],mat(col,rug=.35),pos=(x,y,b))
    torno('pa%s'%x,[(r*.92,h-.32),(r*1.05,h-.29),(r*1.08,h-.25),(r*1.08,h-.07),(r*1.05,h-.03),(r*.96,h-.02)],mat('oro',rug=.3),pos=(x,y,b))
    torno('pt%s'%x,[(r*1.0,h-.05),(r*1.0,h-.02),(r*.98,h),(.001,h)],mat('blanco',rug=.15),pos=(x,y,b))
    n=max(14,round(r*2*pi/.30))
    for i in range(n):
        a=2*pi*i/n;FOCOS.append((x+r*1.09*math.sin(a),y-r*1.09*math.cos(a),b+h-.16,.045,'ped%s'%x,i))
def letrero(P,x,z=9.72,y=-.35,tam=.86,h=1.24,dos=None):
    """Todos los letreros miden lo mismo de alto y de letra. P: [(palabras, color)] en un renglón; dos: segundo renglón"""
    R=[P]+([dos] if dos else []);H_=h+(.80 if dos else 0);w=0;F=[]
    for r in R:
        L=[]
        for s_,c in r:o=letra('lt%d%s'%(len(OB),s_[:2]),s_,mat('l_'+c,col=COL[c],rug=.75),tam,g=.18,bis=.02,esp=1.03);L.append((o,o.dimensions.x))
        F.append((L,sum(q[1] for q in L)+.30*(len(L)-1)));w=max(w,F[-1][1])
    w+=1.0
    placa('l0',[caja(x,z,w+.42,H_+.42,.36)],mat('tinta'),g=.22,bis=.05,pos=(0,y+.16,0))
    placa('l1',[caja(x,z,w,H_,.22)],mat('blanco'),g=.16,bis=.035,pos=(0,y,0))
    for i,(L,t) in enumerate(F):
        e=x-t/2
        for o,d in L:o.location=(e+d/2,y-.15,z+((.40,-.40)[i] if dos else 0)-.0);e+=d+.30
    bul(caja(x,z,w+.21,H_+.21,.29),.3,y+.04,.05,'let')
