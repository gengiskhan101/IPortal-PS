from PIL import Image, ImageDraw, ImageFont, ImageFilter
import math, os
S=1024
img=Image.new('RGBA',(S,S),(0,0,0,0))
d=ImageDraw.Draw(img)
# dark rounded square background
d.rounded_rectangle([8,8,S-8,S-8],radius=200,fill=(7,17,38,255))
# glow ring layers
for r,w,alpha in [(330,90,40),(330,64,70),(330,44,120)]:
    layer=Image.new('RGBA',(S,S),(0,0,0,0)); ld=ImageDraw.Draw(layer)
    ld.ellipse([S/2-r,S/2-r,S/2+r,S/2+r],outline=(40,140,255,alpha),width=w)
    img.alpha_composite(layer.filter(ImageFilter.GaussianBlur(18)))
d=ImageDraw.Draw(img)
# gradient-ish ring: draw arcs with varying blue/cyan
r=330
for a in range(0,360,2):
    t=a/360
    col=(int(30+40*math.sin(t*6.28)),int(150+80*math.cos(t*6.28)),255,255)
    d.arc([S/2-r,S/2-r,S/2+r,S/2+r],start=a,end=a+3,fill=col,width=52)
# inner disc
d.ellipse([S/2-285,S/2-285,S/2+285,S/2+285],fill=(10,26,54,255))
# IP text
for path in ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf']:
    font=ImageFont.truetype(path,300)
d.text((S/2,S/2+8),'IP',font=font,fill=(235,246,255,255),anchor='mm')
ROOT=os.path.dirname(os.path.abspath(__file__))
img.save(os.path.join(ROOT,'www','icon-512.png'))
for s in [48,72,96,144,192,256,512]:
    img.resize((s,s),Image.LANCZOS).save(os.path.join(ROOT,f'icon-{s}.png'))
img.save(os.path.join(ROOT,'icon.ico'),sizes=[(16,16),(32,32),(48,48),(64,64),(128,128),(256,256)])
print('ok')
