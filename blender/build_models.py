import bpy,bmesh,math,random
from mathutils import Vector
random.seed(3); bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; MATS={}
def M(h,r=.6,m=0):
    k=(h,r,m)
    if k not in MATS:
        a=bpy.data.materials.new(f"m{h:06x}_{len(MATS)}");a.use_nodes=True;b=a.node_tree.nodes['Principled BSDF']
        lin=lambda c:c/12.92 if c<.04045 else ((c+.055)/1.055)**2.4
        b.inputs['Base Color'].default_value=[lin((h>>s&255)/255) for s in(16,8,0)]+[1]
        b.inputs['Roughness'].default_value=r;b.inputs['Metallic'].default_value=m;MATS[k]=a
    return MATS[k]
def add(me,mat,p,loc=(0,0,0),sc=(1,1,1),rot=(0,0,0)):
    me.materials.append(mat)
    for f in me.polygons:f.use_smooth=True
    o=bpy.data.objects.new('p',me);S.collection.objects.link(o);o.parent=p;o.location=loc;o.scale=sc;o.rotation_euler=rot;return o
def root(n,p=None,loc=(0,0,0)):
    o=bpy.data.objects.new(n,None);S.collection.objects.link(o);o.parent=p;o.location=loc;return o
def ball(p,mat,loc,sc,rot=(0,0,0)):
    b=bmesh.new();bmesh.ops.create_icosphere(b,subdivisions=3,radius=1);me=bpy.data.meshes.new('s');b.to_mesh(me);return add(me,mat,p,loc,sc,rot)
def box(p,mat,loc,size,bev=.012,rot=(0,0,0)):
    b=bmesh.new();bmesh.ops.create_cube(b,size=1);bmesh.ops.scale(b,vec=size,verts=b.verts);me=bpy.data.meshes.new('b');b.to_mesh(me)
    o=add(me,mat,p,loc,rot=rot);v=o.modifiers.new('v','BEVEL');v.width=bev;v.segments=3;return o
def grid(p,mat,fn,nu,nv,**k):
    V=[fn(i/nu,j/nv) for j in range(nv+1) for i in range(nu+1)];w=nu+1
    F=[(j*w+i,j*w+i+1,(j+1)*w+i+1,(j+1)*w+i) for j in range(nv) for i in range(nu)]
    me=bpy.data.meshes.new('g');me.from_pydata(V,[],F);return add(me,mat,p,**k)
def lathe(p,mat,prof,fold=0,loc=(0,0,0),seg=48):
    def fn(u,v):
        t=v*(len(prof)-1);i=min(int(t),len(prof)-2);f=t-i
        r,z=(prof[i][c]*(1-f)+prof[i+1][c]*f for c in(0,1));a=u*math.tau;r*=1+fold*(1-v)*math.sin(a*12)
        return(r*math.cos(a),r*math.sin(a),z)
    return grid(p,mat,fn,seg,(len(prof)-1)*4,loc=loc)
def tube(p,mat,a,b,r1,r2):
    a,b=Vector(a),Vector(b);d=b-a
    o=lathe(p,mat,[(0,-r1*.6),(r1,0),(r2,d.length),(0,d.length+r2*.6)],loc=a,seg=14);o.rotation_mode='QUATERNION';o.rotation_quaternion=d.to_track_quat('Z','Y');return o
def fuse(objs,vox):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0];bpy.ops.object.transform_apply(location=False,rotation=True,scale=True);bpy.ops.object.join();o=objs[0]
    r=o.modifiers.new('r','REMESH');r.mode='VOXEL';r.voxel_size=vox;r.use_smooth_shade=True
    s=o.modifiers.new('s','SMOOTH');s.iterations=6;s.factor=.6
    o.modifiers.new('d','DECIMATE').ratio=.3;return o
def petal(p,mat,loc,L,W,yaw,tilt,cup=.4):
    def fn(u,v):
        w=W*math.sin(math.pi*min(v*.82+.08,1));x=(u-.5)*w;return(x,v*L,cup*(x*x/max(W,1e-4)*2+v*v*L*.35))
    grid(p,mat,fn,6,8,loc=loc,rot=(tilt,0,yaw))
def rose(p,c,loc,k=1):
    for n,L,t in((3,.035,1.3),(5,.05,.95),(6,.065,.5),(6,.075,.15)):
        for i in range(n):petal(p,M(c,.55),loc,L*k,L*1.2*k,i*math.tau/n+L*40,t,.7)
wood,gold,cream,dark=M(0x8a5a3b,.4),M(0xd9b574,.25,1),M(0xf6ecdd,.55),M(0x231712,.3)
R={}
def new(n):R[n]=root(n);return R[n]
t=new('table')
box(t,wood,(0,0,.765),(1,1,.045),.015);box(t,M(0x6d442c,.45),(0,0,.715),(.88,.86,.07))
for x in(-.42,.42):
    for y in(-.4,.4):lathe(t,wood,[(0,0),(.022,0),(.03,.03),(.018,.08),(.035,.45),(.024,.6),(.038,.69),(0,.7)],loc=(x,y,0),seg=16)
v=new('vase');lathe(v,M(0xe9e2da,.15),[(0,0),(.09,0),(.15,.1),(.14,.22),(.06,.36),(.055,.42),(.085,.48),(.07,.47)])
for i in range(9):
    a=i*2.4;r=.04+.016*i;h=.72-.014*i+random.random()*.04;top=(r*math.cos(a),r*math.sin(a),h)
    tube(v,M(0x3f6b3a),(0,0,.3),top,.006,.005);rose(v,[0xd9667a,0xf3b6bd,0xfbf0e4][i%3],top)
    petal(v,M(0x4f7d44),(top[0]*.6,top[1]*.6,h*.82),.12,.06,a-1.57,.25)
g=new('plant');lathe(g,M(0xb8704f,.8),[(0,0),(.13,0),(.19,.3),(.21,.32),(.21,.36),(.17,.36),(.16,.32),(0,.31)])
for i in range(34):petal(g,M([0x2f5d35,0x44764a,0x5b8c52][i%3],.5),(0,0,.31+i*.006),.45-i*.006,.14,i*2.4,1.25-i*.028,-.5)
d=new('teddy');fur,pale=M(0xa8764c,1),M(0xe4c9a8,1)
def S_(l,s):return ball(d,fur,l,s)
fuse([S_((0,0,.25),(.21,.18,.24)),S_((0,0,.57),(.2,.18,.18))]+[S_((x*.15,0,.73),(.075,.045,.075)) for x in(-1,1)]
 +[tube(d,fur,(x*.16,-.03,.36),(x*.27,-.12,.17),.07,.065) for x in(-1,1)]+[tube(d,fur,(x*.11,-.02,.11),(x*.19,-.26,.08),.095,.085) for x in(-1,1)],.014)
ball(d,pale,(0,-.165,.53),(.092,.065,.068));ball(d,dark,(0,-.228,.56),(.032,.02,.022))
for x in(-1,1):
    ball(d,dark,(x*.072,-.168,.615),(.022,.015,.025));ball(d,M(0xffffff,.2),(x*.066,-.182,.624),(.006,.004,.006))
    ball(d,pale,(x*.19,-.342,.08),(.055,.012,.055));ball(d,M(0xb8364c,.4),(x*.055,-.178,.415),(.06,.022,.04),(0,x*.35,0))
ball(d,M(0x8e2338,.4),(0,-.19,.415),(.025,.022,.025))
mb=new('musicbox');w=M(0x6e3b28,.3)
box(mb,w,(0,0,.085),(.32,.23,.13),.02);box(mb,w,(0,0,.172),(.34,.25,.04),.018)
for z in(.028,.148):box(mb,gold,(0,0,z),(.335,.245,.012),.004)
for x in(-.13,.13):
    for y in(-.09,.09):ball(mb,gold,(x,y,.012),(.022,.022,.016))
lathe(mb,gold,[(0,.19),(.05,.19),(.012,.205),(.01,.23),(0,.23)])
l=new('letter');pa=M(0xf1e3c8,.85)
box(l,pa,(0,0,.008),(.38,.26,.012),.004)
for a,b in((-.19,.13),(.19,.13)):tube(l,M(0xd8c39c,.9),(a,b,.016),(0,-.01,.016),.0025,.0025)
ball(l,M(0x8f1f2e,.35),(0,-.01,.018),(.038,.038,.01))
c=new('candle');lathe(c,gold,[(0,0),(.08,0),(.075,.015),(.02,.03),(.016,.07),(.055,.085),(0,.085)]);lathe(c,cream,[(0,.085),(.038,.085),(.036,.23),(.022,.222),(0,.22)])
bk=new('book');cv=M(0x8c3448,.45)
box(bk,cream,(.008,0,.03),(.39,.27,.042),.006)
for z in(.006,.056):box(bk,cv,(0,0,z),(.42,.3,.012),.005)
box(bk,cv,(-.205,0,.031),(.025,.3,.062),.01);box(bk,gold,(.02,0,.064),(.2,.1,.003),.001)
gb=new('giftbase');box(gb,cream,(0,0,.18),(.56,.56,.36),.025)
gl=new('giftlid');box(gl,M(0xc8667a,.4),(0,0,0),(.6,.6,.1),.025)
ve=M(0x5c1f33,.95)
rb=new('rbbase');box(rb,ve,(0,0,0),(.22,.22,.1),.035);box(rb,cream,(0,0,.047),(.17,.17,.012),.005)
rl=new('rblid');box(rl,ve,(0,0,0),(.22,.22,.07),.03)
sh=new('shoe');lm=M(0xe8ded2,.35);ball(sh,lm,(0,-.035,.0),(.06,.13,.035));tube(sh,lm,(0,.075,-.01),(0,.075,.04),.052,.048);ball(sh,dark,(0,.072,.043),(.038,.045,.008))
def export(n,objs):
    bpy.ops.object.select_all(action='DESELECT')
    for r in objs:
        for o in [r,*r.children_recursive]:o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=f'models/{n}.glb',use_selection=True,export_apply=True)
def blob(p,m,l,s):
    o=ball(p,m,l,s);return o
def leaves(p,c,n,rad,L):
    for i in range(n):
        d=Vector((random.gauss(0,1),random.gauss(0,1),random.gauss(0,1))).normalized();q=Vector(c)+Vector((d.x*rad[0],d.y*rad[1],d.z*rad[2]))
        grid(p,M(random.choice(LV),.7),lambda u,v:((u-.5)*L*.7*math.sin(math.pi*(v*.8+.1)),v*L,(v*v)*L*.3),2,3,loc=q,rot=(random.uniform(-1,1),random.uniform(-1,1),random.random()*6))
def joined(r):
    bpy.ops.object.select_all(action='DESELECT');c=list(r.children)
    for o in c:o.select_set(True)
    bpy.context.view_layer.objects.active=c[0];bpy.ops.object.join()
bark=M(0x6e4a34,.95)
for n,LV,core in(('tree',[0x4f8a3c,0x6aa548,0x86bb55],0x3f7434),('blossom',[0xf4b6c6,0xfbd5de,0xe98fa8],0xd9859c)):
    t=new(n);tube(t,bark,(0,0,0),(0,0,2.2),.27,.15)
    for c in((0,0,3.6),(-1,.2,3),(1,-.2,3.1),(.2,.9,3.2),(-.2,-.9,3.3),(.4,.1,4.4)):
        tube(t,bark,(0,0,1.7),c,.11,.03);blob(t,M(core,.9),c,(.7,.7,.6));leaves(t,c,130,(.95,.95,.8),.24)
    joined(t)
for n,fc in(('bushP',0xee7f9c),('bushY',0xffd23f),('bushW',0xfdf6ff)):
    LV=[0x3f7a38,0x599440,0x74ab4c];t=new(n)
    for c in((0,0,.2),(-.22,.08,.15),(.2,-.1,.15)):blob(t,M(0x3c6e34,.9),c,(.24,.24,.2));leaves(t,c,45,(.27,.27,.23),.11)
    for i in range(14):
        a=i*2.4;r=.07+.022*i;q=(r*math.cos(a),r*math.sin(a),.47-r*.4)
        for k in range(5):grid(t,M(fc,.6),lambda u,v:((u-.5)*.055*math.sin(math.pi*(v*.7+.2)),v*.058,v*v*.02),2,3,loc=q,rot=(.2,0,k*math.tau/5))
        ball(t,M(0xf5a623,.6),q,(.017,.017,.013))
    joined(t)
export('props',R.values())
# Nurcan
N=root('nurcan');skin,hair,dress,lip=M(0xe8b99a,.55),M(0x4a2a1c,.45),M(0xf7f3ee,.7),M(0xb9566a,.35)
body=root('body',N);lathe(body,dress,[(0,.98),(.12,.98),(.115,1.08),(.15,1.24),(.16,1.33),(.12,1.4),(.05,1.43),(0,1.43)]).scale=(1,.75,1)
lathe(body,dress,[(.47,.16),(.4,.36),(.29,.62),(.18,.87),(.12,1.0)],fold=.07,seg=96)
lathe(body,gold,[(.124,.975),(.13,.99),(.124,1.01)])
tube(body,skin,(0,0,1.38),(0,0,1.5),.046,.04)
for x,n in((-1,'legL'),(1,'legR')):
    g=root(n,N,(x*.085,0,.8));tube(g,skin,(0,0,0),(0,0,-.72),.062,.035);ball(g,lm,(0,-.045,-.755),(.055,.12,.045))
for x,n in((-1,'armL'),(1,'armR')):
    a=root(n,N,(x*.17,0,1.33));ball(a,dress,(0,0,-.015),(.068,.065,.07))
    tube(a,skin,(0,0,-.03),(x*.07,0,-.29),.038,.028);tube(a,skin,(x*.07,0,-.29),(x*.1,-.04,-.53),.029,.019)
    ball(a,skin,(x*.104,-.044,-.565),(.02,.031,.042))
    for k in range(4):tube(a,skin,(x*.104,-.066+k*.015,-.585),(x*.108,-.07+k*.015,-.64),.0075,.006)
    tube(a,skin,(x*.095,-.065,-.55),(x*.08,-.088,-.59),.009,.007)
h=root('head',N,(0,0,1.56))
fuse([ball(h,skin,(0,0,.02),(.108,.11,.122)),ball(h,skin,(0,-.022,-.045),(.07,.08,.065))],.007)
for x in(-1,1):
    ball(h,M(0xf8f4f0,.2),(x*.04,-.1,.022),(.022,.012,.013));ball(h,M(0x4a2c18,.15),(x*.039,-.1105,.022),(.0105,.004,.0115));ball(h,dark,(x*.039,-.114,.022),(.0048,.002,.0055));ball(h,M(0xffffff,.1),(x*.036,-.116,.027),(.0025,.001,.0025))
    for z,r,z2 in((.033,.0028,.033),(.052,.004,.05)):
        tube(h,hair,(x*.018,-.111,z),(x*.042,-.116,z2+.007),r,r);tube(h,hair,(x*.042,-.116,z2+.007),(x*.066,-.102,z2),r,r*.6)
    ball(h,skin,(x*.108,0,0),(.012,.02,.028))
tube(h,skin,(0,-.108,.02),(0,-.12,-.018),.007,.011)
for z,s in((-.048,(.027,.008,.0065)),(-.06,(.023,.009,.008))):ball(h,lip,(0,-.104,z),s)
hs=[ball(h,hair,(0,.028,.055),(.126,.122,.108)),ball(h,hair,(0,.07,-.04),(.118,.07,.15))]
for x in(-1,1):
    hs+=[tube(h,hair,(x*.03,-.075,.125),(x*.108,-.045,.045),.026,.034),tube(h,hair,(x*.112,-.02,.05),(x*.13,-.005,-.13),.038,.042),tube(h,hair,(x*.13,-.005,-.13),(x*.12,-.02,-.31),.042,.018)]
for i in range(7):
    x=(i-3)*.036;hs.append(tube(h,hair,(x,.085,-.02),(x*1.35,.1+.012*(i%2),-.42),.035,.016))
fuse(hs,.007)
export('nurcan',[N])
# preview
for i,n in enumerate(['teddy','plant','vase','musicbox','book']):R[n].location=(.65+i*.5,0,0)
for n,o in R.items():
    if n not in('teddy','plant','vase','musicbox','book'):o.location=(i*9,9,0)
N.location=(0,0,0)
cam=bpy.data.cameras.new('c');cam.type='ORTHO';cam.ortho_scale=3.4;co=add.__globals__['bpy'].data.objects.new('cam',cam);S.collection.objects.link(co);co.location=(1.25,-6,.85);co.rotation_euler=(math.pi/2,0,0);S.camera=co
su=bpy.data.objects.new('sun',bpy.data.lights.new('sun','SUN'));su.data.energy=2.5;su.rotation_euler=(.8,0,.5);S.collection.objects.link(su)
W=bpy.data.worlds.new('w');S.world=W;W.use_nodes=True;bg=W.node_tree.nodes['Background'];bg.inputs[0].default_value=(.6,.55,.52,1);bg.inputs[1].default_value=.6
bpy.ops.wm.save_as_mainfile(filepath=bpy.path.abspath('//')+'blender/Nurcan.blend' if False else __import__('os').path.abspath('blender/Nurcan.blend'))
S.render.engine='CYCLES';S.cycles.samples=24;S.render.resolution_x=1400;S.render.resolution_y=750;S.render.filepath='/tmp/prev.png';bpy.ops.render.render(write_still=True)
