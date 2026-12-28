"""Ilustración de control terrestre sobre el arte original de Jezero."""
from pathlib import Path
from math import sin, cos, pi
from random import Random
from PIL import Image, ImageDraw, ImageFilter

ui = Path(__file__).resolve().parents[1] / "public/ui"
arte = ui / "illustrations"
base = Image.open(arte / "intro-02-1600.webp").convert("RGB")
s = 3
size = (960*s, 540*s)
scene = Image.new("RGB", size)
d = ImageDraw.Draw(scene)
rng = Random(47)

def xy(points):
    return [(round(x*s), round(y*s)) for x, y in points]

def poly(c, *points):
    d.polygon(xy(points), fill="#"+c)

def line(c, w, *points):
    d.line(xy(points), fill="#"+c, width=round(w*s), joint="curve")

def disk(c,x,y,r):
    d.ellipse(xy([(x-r,y-r),(x+r,y+r)]),fill="#"+c)

stops = [(40,(46,84,132)),(168,(129,177,205)),(224,(255,193,145)),(280,(255,232,176)),(360,(240,155,122))]
for (a,c),(b,e) in zip(stops,stops[1:]):
    for j in range(a*s,b*s):
        d.line([(0,j),(960*s,j)],tuple(round(v+(w-v)*(j/s-a)/(b-a)) for v,w in zip(c,e)))
for x,y,k in [(413,178,1),(768,149,.84),(580,129,.42),(326,216,.55),(665,198,.52)]:
    poly("ffe4cc", (x,y),(x+26*k,y-4*k),(x+56*k,y-4*k),(x+77*k,y-12*k),(x+128*k,y-9*k),(x+145*k,y-3*k),(x+207*k,y))
    line("ffc89e",2,(x+38*k,y+4),(x+134*k,y+4))
disk("fff9cc",501,239,25)
for y,c,lit in [(236,"c59089","f4b58d"),(264,"716f85","bd8880"),(295,"3f6270","748c89")]:
    for x in range(250,950,63):
        peak=(x+rng.randrange(10,56),y-rng.randrange(4,32))
        poly(c,(x-48,y+13),peak,(x+92,y+9),(x+92,352),(x-48,352))
        poly(lit,peak,(x+18,y+1),(x+36,y-2),(x-30,y+12))
for x in range(310,920,5):
    y = 310+7*sin(x*.04)
    poly("2b515c",(x-9,345),(x,y-rng.randrange(0,19)),(x+12,345))

def antenna(x,y,k):
    def pt(a,b):
        return x+k*a,y+k*b
    def rod(c,w,*points):
        line(c,max(.6,k*w),*(pt(*p) for p in points))
    def face(c,*points):
        poly(c,*(pt(*p) for p in points))
    for side in [-1,1]:
        rod("384963",7,(0,0),(side*32,99))
        rod("ded4bf",3,(-2,0),(side*32-2,99))
        rod("55677a",3,(side*25,82),(-side*14,48))
    face("354459",(-48,112),(-43,94),(27,94),(49,100),(49,112))
    face("f7ddb6",(-48,112),(-43,94),(4,94),(4,112))
    face("62738a",(-95,-83),(79,3),(37,23),(-15,22),(-58,-4))
    for i in range(10):
        a=i*pi/10
        rod("cdc9bd",1.7,(-6,22),(-8+87*cos(a)+11*sin(a),-40+43*cos(a)-21*sin(a)))
    disk("35455c",*pt(0,22),12*k)
    disk("adbdc6",*pt(-3,20),7*k)
    def rim(t,f=1):
        return (-8+f*(87*cos(t)+13*sin(t)),-40+f*(43*cos(t)-26*sin(t)))
    for f,c in [(1.03,"fff1cd"),(.98,"e9dfd3"),(.84,"c3c9d0"),(.61,"a8b5c5"),(.31,"879cb2")]:
        face(c,*(rim(j*pi/32,f) for j in range(64)))
    for i in range(18):
        rod("eef1e5",.8,(-8,-40),rim(i*pi/9))
    for t in (0,pi,pi/2,1.5*pi):
        rod("495f76",2,rim(t,.93),(42,-127))
        rod("fff1dc",.8,rim(t,.93),(41,-128))
    face("39485f",(32,-122),(39,-136),(54,-129),(47,-114))
    rod("ffe2ac",3,(38,-135),(54,-128))

antenna(405,277,.39)
antenna(824,264,.5)
antenna(635,220,.94)
poly("344e61",(300,329),(913,323),(911,354),(300,354))
line("ffcc95",2,(300,329),(913,323))
mask = Image.new("L",size)
ImageDraw.Draw(mask).polygon(xy([(292,187),(351,121),(857,51),(932,124),(892,292),(832,347),(319,341),(330,323),(339,301),(341,272),(337,243),(329,224),(315,205)]),255)
frame = Image.composite(scene,base.resize(size),mask.filter(ImageFilter.GaussianBlur(1.9)))
d = ImageDraw.Draw(frame)
poly("53677a",(630,416),(868,416),(938,461),(938,540),(616,540))
poly("e1dacf",(631,416),(868,416),(938,461),(610,461))
poly("b6b8bc",(610,461),(938,461),(926,478),(610,478))
poly("364b63",(654,431),(805,423),(853,435),(764,444),(679,439))
poly("aab0b7",(426,418),(629,420),(659,456),(596,469),(538,437),(420,434))
poly("eee6dc",(426,423),(628,425),(656,448),(596,456),(535,431),(421,431))
poly("596a80",(596,456),(656,448),(655,490),(584,494))
# Consola inclinada, carenado y pantalla de recepción.
poly("354258",(423,417),(450,335),(609,335),(631,350),(628,430),(466,437))
poly("efe4d7",(418,423),(446,337),(453,332),(611,332),(616,338),(593,424))
poly("8495a6",(593,424),(616,338),(629,350),(633,435))
poly("102c42",(433,409),(454,342),(603,342),(585,409))
for y in range(355,409,13):
    line("22516a",.8,(452,y),(584,y))
for x in range(461,584,15):
    line("22516a",.8,(x,345),(x-15,405))
disk("ed8657",478,374,20)
poly("ba5441",(460,380),(474,383),(487,375),(496,366),(495,381),(486,391),(474,393),(466,389))
line("ffbd83",3,(464,366),(474,362),(484,363))
line("91fffd",2,(507,375),(515,375),(521,364),(524,385),(532,354),(535,395),(542,375),(548,375))
line("ffbd65",2,(560,375),(566,368),(569,381),(574,375),(582,375))
line("4f596b",5,(424,423),(596,423))
line("9df9fe",2,(445,416),(483,416))
iris = Image.open(ui/"portraits/iris.webp").convert("RGBA")
iris = iris.crop(iris.getbbox()).resize((172*s,157*s))
frame.paste(iris,(678*s,276*s),iris)
frame.resize(base.size,Image.Resampling.LANCZOS).save(arte/"control-tierra.webp",quality=94)
