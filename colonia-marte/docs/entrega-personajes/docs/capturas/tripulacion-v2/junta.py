"""Puts the walk together for Maria Paula: her side and the recorded person, three quarters and the recorded person, front and back.   python junta.py <folder>      reads <folder>/v, writes tess-camina.mp4"""
import sys, subprocess; from pathlib import Path; from PIL import Image, ImageDraw, ImageFont
S = sys.argv[1]; A = Path(__file__).resolve().parent; F = ImageFont.truetype('C:/Windows/Fonts/segoeuib.ttf', 30); p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', '1280x960', '-r', '30', '-i', '-', '-c:v', 'libx264', '-crf', '21', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(A/'tess-camina.mp4')], stdin=subprocess.PIPE)
for a, b, ta, tb in (('b', 'pb', 'Tess', 'La persona grabada'), ('a', 'pa', 'Tess', 'La persona grabada'), ('c', 'd', 'De frente', 'De atrás')):
    for f in range(1, 151):
        im = Image.new('RGB', (1280, 960)); [im.paste(Image.open(f'{S}/v/{n}-{f:04d}.png').convert('RGB'), (x, 0)) for n, x in ((a, 0), (b, 640))]; d = ImageDraw.Draw(im); d.line([(640, 0), (640, 960)], fill=(244, 239, 231), width=4); [d.text((x+24, 20), t, font=F, fill=(42, 36, 32)) for t, x in ((ta, 0), (tb, 640))]; p.stdin.write(im.tobytes())
p.stdin.close(); p.wait(); print('FILM', (A/'tess-camina.mp4').stat().st_size//1024, 'KB')
