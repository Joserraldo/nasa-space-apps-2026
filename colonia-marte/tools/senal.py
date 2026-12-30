"""Plano de la señal: fondos, poses, iluminación y grano de papel."""
from pathlib import Path
from math import sin, cos, pi
import subprocess
import random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

out = Path(__file__).resolve().parents[1] / "public/ui/illustrations"
W,H = 1280,720
size = W,H
rng = np.random.default_rng(45)
y,x = np.indices((H,W))

def field(w,h):
    a = rng.normal(0,1,(h,w)).astype("float32")
    return np.asarray(Image.fromarray(a).resize(size,Image.Resampling.BICUBIC))

grain = field(W,H)*2 + field(350,200)*1.5 + field(62,39)*3 + field(10,8)*5
def tooth(v,n):
    return np.clip(np.rint(v+field(W,H)*.09+field(420,280)*.24+field(55,48)*.8),0,n-1).astype(int)
yy,xx = tooth(y,H),tooth(x,W)
vignette = np.maximum(0,((x-640)/720)**2+((y-360)/460)**2-.5)*18
paper = (grain-vignette).astype(np.int16)[:,:,None]

def paint(im):
    global d
    d = ImageDraw.Draw(im,"RGBA")

def p(c,*pts):
    d.polygon(pts,"#"+c)

def oval(c,a,b,w,h):
    d.ellipse((a-w,b-h,a+w,b+h),"#"+c)

def stroke(c,w,*pts):
    d.line(pts,"#"+c,w,joint="curve")

def brush(c,w,*pts):
    stroke(c,w,*pts)
    for j in range(8):
        off = rnd.uniform(-w*.8,w*.8)
        stroke(c+"76",1,*[(a+rnd.uniform(-2,2),b+off) for a,b in pts])

def soft(a,b,w,h):
    return np.exp(-((x-a)/w)**2-((y-b)/h)**2).astype("float32")

rnd=random.Random(54)
back=Image.new("RGB",size,"#1a223f")
paint(back)
for j in range(110):
    a,b=rnd.randrange(W),rnd.randrange(H)
    brush("29294d",rnd.randrange(6,38),(a,b),(a+100,b-95),(a+240,b-130))
# Ventana al observatorio, últimos colores del crepúsculo.
p("121932",(33,0),(1206,0),(1147,370),(75,402))
p("575785",(88,0),(1170,0),(1105,331),(103,359))
for j in range(0,333,4):
    t=j/333
    stroke("%02x%02x%02x"%(int(33+205*t),int(40+93*t),int(82+44*t)),6,(96,j),(1144-j*.14,j))
for j in range(80):
    oval("ffe9bfd1",rnd.randrange(107,1100),rnd.randrange(210),rnd.choice([1,1,2]),1)
for j in range(18):
    a,b=rnd.randrange(120,1020),rnd.randrange(140,290)
    brush("e19091",4,(a,b),(a+51,b-4),(a+103,b-4))
for a in range(94,1090,96):
    p("39325b",(a,333),(a+30,rnd.randrange(240,310)),(a+108,331))
for a,b,k in [(766,218,1),(1042,253,.48)]:
    for sign in [-1,1]:
        stroke("232040",int(12*k),(a,b),(a+sign*44*k,340))
        stroke("282341",int(5*k),(a+sign*22*k,285),(a-sign*37*k,324))
    p("20203d",(a-99*k,b-80*k),(a+91*k,b-8*k),(a+42*k,b+14*k),(a-13*k,b+13*k),(a-63*k,b-14*k))
    brush("ffbd9b",3,(a-99*k,b-80*k),(a+91*k,b-8*k))
    stroke("292140",4,(a-84*k,b-70*k),(a+31*k,b-114*k),(a+68*k,b-15*k))
    oval("ff9772",a+31*k,b-114*k,5,5)
stroke("13192f",37,(44,343),(1165,343))
stroke("10182e",32,(939,-10),(883,354))
for a in (34,1205):
    stroke("11182f",75,(a,0),(a-20,643))
    for j in range(5):
        stroke("53768a",6,(a-18,142+j*23),(a+8,142+j*23))
back=back.filter(ImageFilter.GaussianBlur(3))
warm = soft(697,467,300,195)
cheek = soft(508,329,128,124)
shine = soft(705,465,112,103)
cool = soft(425,527,302,155)

def ease(t,start,end):
    u=max(0,min(1,(t-start)/(end-start)))
    return u*u*(3-2*u)

def frame(i):
    global rnd
    rnd=random.Random(10)
    t=i/12
    look=ease(t,2.1,2.32)-ease(t,5,5.25)
    turn=ease(t,2.36,2.83)-ease(t,5.18,5.75)
    surprise=ease(t,1.5,1.79)-ease(t,3,3.42)+ease(t,5.3,5.75)
    opening=ease(min(abs(t-j) for j in (1.42,3.92,5.25,7.33)),.025,.17)
    smile=ease(t,6,6.65)
    settle=ease(t,6.1,7)
    signal=ease(t,4.7,5.8)+.36*ease(t,1.24,1.42)*(1-ease(t,1.58,1.87))
    im=back.copy()
    paint(im)
    for j in range(3):
        pulse=(t-1.03-j*.14)
        if 0<pulse<.55:
            rad=8+pulse*86
            d.arc((797-rad,104-rad,797+rad,104+rad),211,306,
                  fill=(255,213,152,int(215*(1-pulse/.55))),width=3)
    # Cuello, parches y costuras del traje.
    oval("19162e",321,454,220,234)
    p("54728b",(88,664),(142,489),(241,420),(433,406),(573,472),(613,675))
    p("a7c0cb",(134,570),(154,480),(243,420),(321,494),(269,605))
    p("d5d9d2",(430,444),(506,432),(563,468),(608,607),(480,570))
    brush("318e9f",16,(126,533),(211,564),(267,576))
    oval("243550",198,495,35,36)
    oval("e07c49",198,494,19,19)
    d.arc((165,485,232,505),5,191,fill="#fff1c8",width=3)
    oval("fff1c8",215,477,3,3)
    oval("263751",349,440,144,61)
    oval("65d6cf",353,430,139,56)
    oval("32203c",353,421,131,52)
    # La mirada anticipa el giro del rostro.
    a=352+turn*32+signal*17
    b=283-turn*13-24*surprise+4*sin(t*2)+9*settle
    oval("15142d",a-44,b-48,191,175)
    oval("ad4550",a,b,171,152)
    oval("e06b59",a+33,b+10,142,136)
    oval("b64955",a-156,b+35,43,49)
    brush("763450",10,(a-178,b+29),(a-161,b+16),(a-140,b+31))
    p("f48b62",(a+119,b+27),(a+142,b+3),(a+172,b+8),(a+161,b+56),(a+128,b+104),(a+66,b+137))
    for j,(u,v,r) in enumerate([(-161,-51,61),(-131,-113,75),(-55,-148,76),(14,-154,66),(80,-142,57),(128,-120,42),(-98,-90,63),(-24,-112,57)]):
        oval("15142e",a+u,b+v+3*sin(t*2+j),r,r*.93)
    for u,v in [(-178,-91),(-106,-167),(-30,-183),(51,-165)]:
        brush("302447",7,(a+u-21,b+v+29),(a+u-9,b+v+5),(a+u+18,b+v-4))
    brush("17142c",12,(a-112,b-131),(a-132,b-185),(a-113,b-219))
    brush("17142c",8,(a-88,b-132),(a-89,b-200),(a-48,b-236))
    # Auriculares y micrófono de entrenamiento.
    stroke("637e98",14,(a-195,b),(a-186,b-110),(a-147,b-171),(a-95,b-198),(a-12,b-210))
    oval("263253",a-170,b+5,51,72)
    oval("adcacc",a-184,b+2,42,64)
    oval("335674",a-194,b+7,27,42)
    d.arc((a-226,b-62,a-142,b+66),201,286,fill="#fce3b5",width=4)
    for j in range(3):
        oval("243452",a-184+j*8,b+50,2,3)
    brush("69eedb",5,(a-207,b+11),(a-196,b-6),(a-190,b+10),(a-180,b-4))
    stroke("27203a",7,(a-175,b+53),(a-143,b+114),(a-59,b+126))
    oval("211932",a-55,b+126,19,10)
    for sign in (-1,1):
        ex=a+49+sign*57+turn*19
        ey=b-6+sign*3
        h=36+surprise*12-8*settle
        if opening<.15:
            brush("40203a",8,(ex-39,ey),(ex-6,ey+8),(ex+34,ey-3))
        else:
            w=46 if sign<0 else 39
            lid=h*opening
            oval("fff0cf",ex,ey,w,lid)
            d.arc((ex-w,ey-lid,ex+w,ey+lid),188,343,fill="#693041",width=4)
            dx=ex+14+look*7+3*signal
            dy=ey+(12-14*look+2*signal)*opening
            oval("853f38",dx,dy,14,19*opening)
            oval("25152d",dx+1,dy-2*opening,11,16*opening)
            oval("fff4ce",dx+5,dy-10*opening,4,4*opening)
            if signal>.1:
                oval("ffad65",dx+6,dy+7*opening,signal*3,signal*3*opening)
        by=ey-h-13-5*surprise+(sign*7*look)
        brush("321930",9,(ex-34,by+5),(ex-12,by-4),(ex+23,by+3-sign*6))
        for j in range(3):
            stroke("af424d",4,(ex-23+j*12,ey+58),(ex-16+j*12,ey+49))
    oval("ac4048",a+61,b+46,15,8)
    if smile:
        cx,cy=a+57-6*smile,b+90
        w=16+14*smile
        arc=[(cx+w*s,cy+smile*(3-14*s*s-4*s)) for s in np.linspace(-1,1,32)]
        stroke("72223a",5,*arc)
        for pt in (arc[0],arc[-1]):
            oval("72223a",*pt,2,2)
        if smile<.65:
            oval("672136",cx,cy,16*(1-smile/.65),16*(1-smile/.65))
    elif surprise>.32 or turn:
        oval("672136",a+57,b+90,12+surprise*5,7+surprise*10)
    else:
        brush("72243d",5,(a+23,b+88),(a+47,b+85),(a+72,b+89))
    # Iris gira sobre el pivote de su columna.
    stroke("20213c",36,(1008,367),(1023,574))
    stroke("6498a4",9,(1015,384),(1031,544))
    oval("344966",1020,554,94,39)
    nod=ease(t,3.1,3.48)-ease(t,4.17,4.65)
    ang=-.09+.29*nod-.10*signal+.06*settle
    def q(u,v):
        return (995+u*cos(ang)-v*sin(ang)-nod*21,317+v*cos(ang)+u*sin(ang)+nod*12+sin(t*2)*5)
    for k,c,shift in [(1.04,"344560",19),(1,"e2d8be",0),(.85,"122039",0)]:
        p(c,*(q(u*k,v*k+shift) for u,v in [(-131,-61),(-108,-94),(97,-94),(132,-67),(132,62),(105,91),(-109,91),(-131,61)]))
    p("add8ef19",q(-111,-44),q(-88,-77),q(30,-77),q(-72,76),q(-110,52))
    for u in [-63,24]:
        u-=12*signal
        if t<3.12 or t>4.92:
            brush("7ffce4",10,q(u-18,0),q(u,-17),q(u+16,-1))
        elif nod>.95 and t<3.72:
            stroke("89ffdd",8,q(u-14,0),q(u+14,0))
        else:
            stroke("89ffdf",15,q(u,-19),q(u,-2+nod*10))
    brush("84ffeb",6,q(-38-12*signal,21),q(-19-12*signal,29),q(-12*signal,20))
    for j in range(3):
        oval("ffb658" if t>1.27+j*.22 else "716178",*q(55+j*13,84),3,3)
    if 3.3<t<4.33:
        for j in range(3):
            stroke("ffce83",6,q(137+j*7,-53+j*31),q(164+j*7,-70+j*38))
    # Mesa, proyector y mano que se detiene al llegar la señal.
    p("24223f",(0,585),(1280,538),(1280,720),(0,720))
    brush("537693",6,(0,587),(750,554),(1279,543))
    oval("10152b",704,574,151,33)
    oval("4c6980",704,562,144,27)
    oval("14203a",704,559,124,21)
    oval("6fdcd4",704,559,92,9)
    reach=20*ease(t,1,1.6)+63*ease(t,6.6,7.6)
    lift=48*(ease(t,1.38,1.78)-ease(t,2.5,3))+27*ease(t,6.5,7.5)
    u,v=379+reach,562-lift
    stroke("b8ccd1",78,(173,554),(208,592),(u-42,v+12))
    stroke("338392",75,(u-77,v+18),(u-53,v+11))
    # Una silueta continua de perfil; el pulgar descansa sobre los nudillos.
    point=ease(t,6.57,7.53)
    tilt=.13-lift*.004-.32*point
    def hand(x,y):
        return u+x*cos(tilt)-y*sin(tilt),v+x*sin(tilt)+y*cos(tilt)
    def contour(*nodes):
        pts=[hand(*pt) for pt in nodes]
        for _ in range(3):
            pts=[(a[0]*k+b[0]*(1-k),a[1]*k+b[1]*(1-k))
                 for a,b in zip(pts,pts[1:]+pts[:1]) for k in (.75,.25)]
        return pts
    tip=36+63*point
    rise=-6-24*point
    p("da634e",*contour((-58,-15),(-34,-19),(-4,-33),(24,-32),(49,-17),
                         (49,5),(43,14),(36,23),(28,31),(16,36),(-6,35),(-34,25),(-58,29)))
    p("f58b61",*contour((-57,-15),(-31,-19),(-5,-34),(22,-34),(tip-6,rise-11),
                         (tip+6,rise-7),(tip+6,rise+4),(tip-2,rise+9),
                         (32,-9+12*(1-point)),(21,11),(-16,20),(-57,19)))
    for j in range(3):
        f=40-8*j
        g=-5+12*j
        p("b44946",*contour((f-25,g-7),(f+9,g-6),(f+7,g+12),(f-16,g+14)))
        p("ed7955",*contour((f-26,g-8),(f+9,g-8),(f+7,g+10),(f-18,g+12)))
    p("f89064",*contour((-25,-9),(-10,-21),(10,-20),(30,-4),(31,6),(23,10),(4,1),(-7,14),(-24,12)))
    stroke("b94b49",2,hand(5,1),hand(21,9),hand(27,8))
    stroke("ffbd89",3,hand(13,-9),hand(22,-3))
    if t>1.28:
        radius=13+65*ease(t,4.94,5.8)
        if t>4.94:
            h=458-45*ease(t,5,6.2)
            def planet(u,v):
                return (703+radius*u,h+radius*v)
            oval("d34c26",703,h,radius,radius)
            p("7e2927",*(planet(u,v) for u,v in [(-.93,.02),(-.66,-.23),(-.29,-.17),(-.15,-.5),(.08,-.65),(.05,-.22),(.3,.02),(.16,.32),(-.29,.48),(-.5,.19)]))
            p("9c3428",*(planet(u,v) for u,v in [(.85,-.39),(.72,.06),(.87,.35),(.38,.77),(.29,.56),(.52,.32),(.47,-.13)]))
            for u,v,r in [(-.42,-.58,.12),(.38,-.36,.09),(-.24,.68,.08),(-.63,.38,.055)]:
                oval("a63825",*planet(u,v),r*radius,r*radius)
            brush("ffd7ab",6,planet(-.36,-.87),planet(-.07,-.95),planet(.28,-.87))
        for j in range(10 if t<5.72 else 0):
            h=460+34*sin(t*6+j*7)
            width=14+53*(.5+.5*sin(i+j))
            stroke("fff0b78a",3,(703-width,h),(703+width,h-5))
    for j in range(26):
            oval("ffdb9b96",rnd.randrange(583,825),540-(rnd.randrange(235)+i*2)%250,2,2)
    light=(warm*.60+shine*.52+cheek*.85)*signal
    rgb=np.array(im)[yy,xx].astype(np.int16)+paper
    for j,c in enumerate([96,55,19]):
        rgb[:,:,j]+=(light*c+cool*[0,19,32][j]).astype(np.int16)
    return Image.fromarray(rgb.clip(0,255).astype("uint8"))

if __name__ == "__main__":
    with subprocess.Popen(["ffmpeg","-loglevel","error","-y","-f","rawvideo","-pix_fmt","rgb24",
                           "-s","1280x720","-r","12","-i","-","-c:v","libx264","-crf","17",
                           "-pix_fmt","yuv420p","-movflags","+faststart",str(out/"senal-v4.mp4")],
                          stdin=subprocess.PIPE) as video:
        for i in range(108):
            image=frame(i)
            video.stdin.write(image.tobytes())
        image.save(out/"senal-v4.webp",quality=93)
    if video.returncode:
        raise SystemExit(video.returncode)
