"""Builds the optimized UI v2 image set (WebP) from the approved Codex/NASA sources.

Usage: python -I tools/build-ui-v2-assets.py <codex-ui-dir> <nasa-dir>
Outputs to public/ui/v2/. Every file stays under its budget; the script prints sizes and fails if one does not.
"""
import os
import sys

import numpy as np
from PIL import Image

SRC, NASA = sys.argv[1], sys.argv[2]
OUT = os.path.join(os.path.dirname(__file__), "..", "public", "ui", "v2")
os.makedirs(OUT, exist_ok=True)
BUDGET_KB = 300
written = []


def save(img, name, quality=82, budget=BUDGET_KB):
    path = os.path.join(OUT, name)
    img.save(path, quality=quality, method=6)
    kb = os.path.getsize(path) / 1024
    written.append((name, kb))
    if kb > budget:
        raise SystemExit(f"{name} pesa {kb:.0f} KB (tope {budget})")


def fit(img, width):
    return img.resize((width, round(width * img.height / img.width)), Image.LANCZOS)


def cover(img, w, h):
    scale = max(w / img.width, h / img.height)
    img = img.resize((round(img.width * scale), round(img.height * scale)), Image.LANCZOS)
    x, y = (img.width - w) // 2, (img.height - h) // 2
    return img.crop((x, y, x + w, y + h))


def key_magenta(img):
    a = np.array(img.convert("RGBA")).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    m = np.minimum(r, b) - g
    alpha = np.clip(255 * (1 - (m - 40) / 70), 0, 255)
    alpha[m <= 40] = 255
    spill = (m > 40) & (m <= 110)
    a[..., 0] = np.where(spill, np.minimum(r, g + 40), r)
    a[..., 2] = np.where(spill, np.minimum(b, g + 60), b)
    a[..., 3] = np.minimum(a[..., 3], alpha)
    out = Image.fromarray(a.astype("uint8"), "RGBA")
    return out.crop(out.getbbox())


src = lambda name: Image.open(os.path.join(SRC, name))

# Logo (already transparent) and title background.
logo = src("solar-shield-mission-mars-orbit.png").convert("RGBA")
logo = logo.crop(logo.getbbox())
for w in (480, 960):
    save(fit(logo, w), f"logo-{w}.webp", quality=88)
dawn = src("solar-shield-menu-dawn.png").convert("RGB")
for w in (960, 1600):
    save(fit(dawn, w), f"titulo-{w}.webp", quality=88)

# Printed paper tile.
save(src("printed-paper-tile.png").convert("RGB").resize((512, 512), Image.LANCZOS), "papel.webp", quality=78, budget=40)

# Chapter posters (3:4).
posters = {"c1": "chapter-poster-c1-v2.png", "c2": "chapter-poster-c2.png", "c3": "mars-greenhouse-menu-card-phobos.png",
           "c4": "chapter-poster-c4.png", "c5": "chapter-poster-c5.png", "final": "chapter-poster-final-v2.png"}
for key, name in posters.items():
    p = src(name).convert("RGB")
    save(p.resize((480, 640), Image.LANCZOS), f"poster-{key}.webp", quality=90)

# Mission patches (approved: c2 flat print, c3, c4).
patches = {"c2": "mars-lander-patch-screenprint.png", "c3": "mission-patch-c3-v2.png", "c4": "mission-patch-c4-v2.png", "c5": "mission-patch-c5.png"}
for key, name in patches.items():
    path = os.path.join(SRC, name)
    if not os.path.exists(path):
        print("falta parche", name)
        continue
    p = key_magenta(Image.open(path))
    save(p.resize((192, 192), Image.LANCZOS), f"parche-{key}.webp", quality=88, budget=40)

# Map place banners (panel, 700 px wide).
banners = {"delta": os.environ.get("DELTA_LAKE", "jezero-delta-dusk-banner.png"), "sitio": "c2-mapa-elegir-sitio.png", "aterrizar": "c2-mapa-aterrizar.png",
           "habitat": "c2-mapa-habitat-v2.png"}
for key, name in banners.items():
    path = os.path.join(SRC, name)
    if os.path.exists(path):
        save(fit(Image.open(path).convert("RGB"), 700), f"lugar-{key}.webp", budget=60)
c1 = src("chapter-poster-c1-v2.png").convert("RGB")
save(c1.crop((0, 360, 1200, 875)).resize((700, 300), Image.LANCZOS), "lugar-orbita.webp", budget=60)
# Map place cards cut from the approved panoramas (700x300, like the other place banners).
for key, name in {"antena": "c5-antena-panorama.png", "puente": "c1-puente-panorama.png", "nave": "c1-crucero-panorama.png",
                  "invernadero": "c3-invernadero-panorama.png", "brotes": "c3-brotes-panorama.png"}.items():
    save(cover(src(name).convert("RGB"), 700, 300), f"lugar-{key}.webp", quality=88, budget=60)

# Loading backgrounds (16:9, full screen). Quality 90: at 82 the halftone in flat skies went soft (100 % crops, 2026-11-29).
loading = {"c1-1": "c1-crucero-panorama.png", "c1-2": "c1-puente-panorama.png",
           "c2-1": "c2-jezero-delta-panorama.png", "c2-2": "c2-guijarros-panorama.png", "c2-3": "c2-remolino-panorama.png",
           "c2-4": "c2-mapa-habitat-v2.png",
           "c3-1": "c3-invernadero-panorama.png", "c3-2": "c3-brotes-panorama.png",
           "c4-1": "c4-muro-polvo-panorama.png", "c4-2": "c4-paneles-polvo-panorama.png", "c4-3": "c4-remolino-paneles-panorama.png",
           "c5-1": "c5-antena-panorama.png", "c5-2": "c5-ocaso-azul-panorama.png", "final-1": "final-descenso-panorama.png"}
for key, name in loading.items():
    save(cover(src(name).convert("RGB"), 1280, 720), f"carga-{key}.webp", quality=90)

# NASA photos for the map (public domain, see CREDITOS.md).
jez = Image.open(os.path.join(NASA, "jezero-mro.jpg")).convert("L")
save(fit(jez, 1100), "mapa-jezero.webp", quality=78)
mars = Image.open(os.path.join(NASA, "marte-viking.jpg")).convert("L")
save(fit(mars, 640), "mapa-marte.webp", quality=78, budget=80)

total = sum(kb for _, kb in written)
for name, kb in written:
    print(f"{name:28s} {kb:6.0f} KB")
print(f"TOTAL {len(written)} archivos, {total / 1024:.2f} MB")
