"""The shape of the ring, in numbers only: the picture, the sums and the game read it from here. Eight shells lean on eight feet; between two feet, an arch; behind the arch, the windows."""
import numpy as np; from math import pi
R0, r0, ZC, PISO = 9.5, 2.7, 2.45, .95                                        # tube of cloth: where its middle runs, its radius, height of its middle and of the floor
NB, UM, UI = 8, .80, .72; RT, RI, ZI, RV = 9.3, 6.75, 6.80, 12.5              # feet; half width of the arch outside and inside (1 = to the middle of the foot); crown, inner edge, wall of the windows
ZT = 7.85
def arco(t, h): return .05+h*(1-np.clip(np.abs(t), 0, 1)**2.6)**(1/1.8)
def u_de(a): return ((a*NB/(2*pi)+.5) % 1-.5)*2                               # 0 in the middle of an arch, +-1 in the middle of a foot
KE, LE = 3, 4.1                                                               # the arch of the way in, and how much farther out it goes
def e_de(a): return (np.round(np.asarray(a)*NB/(2*pi)) % NB == KE)*1.
def borde(u, e=0.):
    """Radius and height of the lower edge of the shell; e = 1 in the arch of the way in."""
    t = np.clip(np.abs(u)/UM, 0, 1); return 14.75+(.95+LE*e)*(1-t**2)**2, np.where(np.abs(u) < UM, arco(t, 4.55), -.30)
def techo(u, R, e=0.):
    """Near the edge it follows the arches; higher up only a soft wave is left, so that no fold holds dust or water of the cleaning."""
    RE, zE = borde(u, e); x = np.clip((R-RT)/(RE-RT), 0, 1); zt = ZT+.12*(1-u**2)**2*np.clip((R-8.0)/1.3, 0, 1); zs = 1.9*(.5+.5*np.cos(pi*np.clip(u, -1, 1)))**.8; zE = zs+(zE-zs)*x**5; f = zE+(zt-zE)*(1-x**(2.9-.5*np.abs(u)**4))**.74; y = np.clip((RT-R)/(RT-RI), 0, 1); return np.where(R >= RT, f, zt-(zt-ZI)*y**2.2)
if __name__ == '__main__':
    print('soil over the tube, in metres, straight out from its skin, by where one looks (degrees from up, + is outwards)')
    for u in (0, .5, 1.):
        l = []
        for g in (-40, -20, 0, 20, 40, 60):
            a = np.radians(g); d = np.arange(0, 9, .01); R = R0+np.sin(a)*(r0+d); z = ZC+np.cos(a)*(r0+d); k = z > techo(np.full(R.shape, u), R); l.append(f'{g:+d}: {d[k.argmax()]:.1f}')
        print(f'  u {u}', '  '.join(l))
