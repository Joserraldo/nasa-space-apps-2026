"""The wall of the house, one function for all: used by the model and by the numbers. Distances in metres; angle a, height z."""
import numpy as np
H, NR, RI, RV = 16.2, 12, 3.75, 3.98                                         # height of the wall, ribs, inner face (the cloth goes inside), plane of the glass
T_ = lambda z: np.clip(np.asarray(z, float), 0, H)/H
def base(z): t = T_(z); return 4.78+.75*np.exp(-np.maximum(np.asarray(z, float), 0)/1.3)-.30*np.sin(np.pi*np.clip(t*1.02, 0, 1))+.10*t**4    # the wall between ribs: thinner in the middle, as less weighs on it
giro = lambda z: .52*T_(z)**1.15                                             # the ribs lean all one way, as the strands of a rope: they also stop the house from twisting
def nervio(z): t = T_(z); return .62+2.05*np.exp(-np.maximum(np.asarray(z, float), 0)/2.5)+.22*t**3, .27+.16*np.exp(-np.maximum(np.asarray(z, float), 0)/2.0)   # how far a rib comes out, and half its width
GE, GS, GV = np.radians(195), np.radians(105), np.radians(-45)                # way in, way to the colony, pipes: no windows there on the ground floor
PISOS = [(2.7, 0, 'taller'), (5.6, 1, 'casa'), (8.5, 0, 'casa'), (11.4, 1, 'casa'), (14.2, 0, 'huerta')]; HV, AV = .98, .46
dif = lambda a, b: np.angle(np.exp(1j*(np.asarray(a)-b)))
VENT = [((2*np.pi*(k+.5)/NR)+float(giro(z)), z, k, q) for z, s, q in PISOS for k in range(s, NR, 2)]; VENT = [v for v in VENT if v[1] > 3 or min(abs(dif(v[0], g)) for g in (GE, GS, GV)) > .48]
def ventana(a, z, e=0.):
    """1 in the middle of a window, 0 at its edge, less outside: tall, with round corners, as a sharp one cracks under pressure."""
    m = np.full(np.broadcast(a, z).shape, -9.)
    for av, zv, *_ in VENT: d = dif(a, av)*4.5; m = np.maximum(m, 1-((np.abs(d)/(AV+e))**4+(np.abs(z-zv)/(HV+e))**4)**.25)
    return m
def radio(a, z, hueco=True):
    p = (np.asarray(a, float)-giro(z))*NR/(2*np.pi); d = np.abs(p-np.round(p))*2*np.pi/NR*base(z); s, w = nervio(z); u = d/w; r = base(z)+s*np.where(u < 1, 1-.42*u**2, .58*np.exp(-(u-1)*1.45)); r = np.maximum(r, base(z))
    if not hueco: return r
    v = ventana(a, z); t = np.clip((v+.10)/.05, 0, 1); return r*(1-t)+(RV-.06)*t
if __name__ == '__main__':
    a = np.linspace(0, 2*np.pi, 960, endpoint=False); z = np.linspace(0, H, 480); A, Z = np.meshgrid(a, z); R = radio(A, Z); da, dz = a[1]-a[0], z[1]-z[0]; V = (.5*(R**2-RI**2)).sum()*da*dz; T = V*1.9; G = 3.71; hu = .5*((radio(a, 0.*a, False)+.45)**2-RI**2).sum()*da; W = ventana(A, Z) < -.25
    print(f'Wall: {V:.0f} m3 of printed soil, {T:.0f} t; its foot of {hu:.0f} m2 presses {T*G/hu:.0f} kPa. Loose soil measured by Viking bears about 130 to 185 in two of its kinds and 21 in the softest: that one is taken away first')
    print(f'Wall between ribs: {(R-RI)[W].min():.2f} m at least, {np.median((R-RI)[W]):.2f} in the middle, {(R-RI).max():.2f} at the foot of a rib'); hv = float(base(8.5)+.12-RV)
    print(f'Windows: {len(VENT)}, {2*HV:.1f} m high, {hv:.2f} deep'); tapa = np.degrees(np.arctan(HV/hv)); L, E = 18.44, 25.19
    print(f'Sun at noon in Jezero ({L} N): {90-L-E:.0f} degrees high in winter, {90-abs(L-E):.0f} in summer. From the middle of a window the sky is seen up to {tapa:.0f}')
    print(f'Cloth house inside: {np.pi*3.6**2*15.4:.0f} m3, 5 floors of {np.pi*3.45**2:.0f} m2; by the size of TransHab about {13.2*(7.2*15.4)/(8.2*11):.0f} t'); print(f'Water in the roof, 0.5 m: {np.pi*3.6**2*.5:.0f} t'); print(f'6 diggers of 2.7 t a day: {T/16.2:.0f} days')
    p = 56.5; print(f'Air pushes the roof up with {p*np.pi*3.6**2/1000:.1f} MN if the cloth did not hold it; {NR} cables would take {p*np.pi*3.6**2/NR:.0f} kN each')
