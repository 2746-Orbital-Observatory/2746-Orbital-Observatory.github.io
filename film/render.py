"""Build the narrated-welcome picture track and subtitle files without external services."""
from pathlib import Path
import json, re, io, base64, subprocess, math, textwrap
import numpy as np
from PIL import Image, ImageDraw, ImageFont
here=Path(__file__).resolve().parent
dist=here.parent
chap=json.loads((here/'chapters.json').read_text())
m=re.search(r'data:image/png;base64,([A-Za-z0-9+/=]+)',(dist/'maps/animation.html').read_text())
mask=np.array(Image.open(io.BytesIO(base64.b64decode(m[1]))).convert('L'),dtype=np.float32)/255
W,H,fps=900,506,22
R=147; size=2*R+1
u,v=np.meshgrid(np.arange(-R,R+1,dtype=float)/R,np.arange(R,-R-1,-1,dtype=float)/R)
rr=u*u+v*v; good=rr<=1; depth=np.sqrt(np.maximum(0,1-rr))
col=(14,44,68); land=(37,118,132)
rng=np.random.default_rng(2746)
stars=[(int(rng.integers(0,W)),int(rng.integers(0,H)),int(rng.integers(25,82))) for _ in range(210)]
F=lambda n,b=False: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans'+('-Bold' if b else '')+'.ttf',n)
type13,type15,type23,type43=F(13,True),F(15),F(23,True),F(43,True)
bg=Image.new('RGB',(W,H),(6,14,25)); d=ImageDraw.Draw(bg)
for x,y,i in stars:d.point((x,y),fill=(i//2,i,i+12))
for r in range(250,145,-2):
 i=(250-r)/(250-145)
 d.ellipse((610-r,245-r,610+r,245+r),fill=(6+int(2*i),14+int(12*i),25+int(14*i)))
for x,y,i in stars:
 if (x-610)**2+(y-245)**2>154**2:d.point((x,y),fill=(i//2,i,i+12))
alpha=Image.fromarray((good*255).astype('uint8'))
lat0=math.radians(25)
z=v*math.cos(lat0)+depth*math.sin(lat0)
elev=np.arcsin(np.clip(z,-1,1))
az=np.arctan2(u,depth*math.cos(lat0)-v*math.sin(lat0))
shade=np.maximum(.28,.69*depth-.36*u+.25*v)*1.18
rim=(1-depth)**2
ys=((math.pi/2-elev)/(math.pi)*899).astype(int).clip(0,899)
par=(np.abs((np.degrees(elev)+5)%15-5)<.32)
def stamp(time):
 n=round(time*1000);return f'{n//3600000:02}:{n//60000%60:02}:{n//1000%60:02}.{n%1000:03}'
offset=0; sub=['WEBVTT','']; transcript=['EARTH 2746 · OBSERVATORY INTRO','Narration script — Jeremy A. Henry','Picture cut: 69 seconds. Read naturally, pausing between chapters.','']
for i,c in enumerate(chap):
 transcript.extend((f'{stamp(offset)[3:8]}  {c["title"]}',*c["lines"],''))
 for j,line in enumerate(c['lines']):
  start=offset+j*c['duration']/2
  sub.extend((f'{stamp(start)} --> {stamp(start+c["duration"]/2-.15)}',line,''))
 offset+=c['duration']
(here/'captions.vtt').write_text('\n'.join(sub)+'\n')
(here/'narration.txt').write_text('\n'.join(transcript))
def render(t):
 i=0; l=t
 while i<len(chap)-1 and l>=chap[i]['duration']:l-=chap[i]['duration'];i+=1
 c=chap[i]; s=l/c['duration']; longitude=math.radians(-20+i*28+30*s)
 lon=(az+longitude+math.pi)%(2*math.pi)-math.pi
 xx=((lon+math.pi)/(2*math.pi)*1799).astype(int).clip(0,1799)
 m=mask[ys,xx][...,None]
 pix=(np.array(col)+(np.array(land)-col)*m)*shade[...,None] + (rim[...,None]*np.array((12,49,53)))
 mer=(np.abs((np.degrees(lon)+5)%15-5)<.3)
 pix+=((par|mer)&good)[...,None]*np.array([9,22,24])
 im=bg.copy();im.paste(Image.fromarray(np.clip(pix,0,255).astype('uint8')),(610-R,245-R),alpha)
 d=ImageDraw.Draw(im)
 d.ellipse((610-R,245-R,610+R,245+R),outline=(75,164,170),width=1)
 d.ellipse((610-175,245-175,610+175,245+175),outline=(40,79,92),width=1)
 d.arc((610-190,245-190,610+190,245+190),int((t*8)%360),int((t*8)%360+80),fill=(92,212,188),width=2)
 if i in (0,1,2):
  # Illustrative callouts, not a geographic plotting or observation layer.
  flip=i==2 and s>.48
  d.line((610,418,610+int(62*s)*(1 if flip else 0),62),fill=(185,232,235),width=2)
  yy=int(95+(125*s if i==2 else 40*s))
  d.line((640,364,675+int(12*s),yy),fill=(247,197,117),width=2)
  d.ellipse((671+int(12*s),yy-4,679+int(12*s),yy+4),fill=(247,197,117))
  d.text((724,135),'MAGNETIC',font=type13,fill='#fbc77d')
  d.text((632,57),'SPIN',font=type13,fill='#b9e8eb')
 if i==3:
  for j in range(3):
   rad=22+(s*100+j*37)%143
   d.arc((610-rad,245-rad,610+rad,245+rad),25,280,fill=(91,205,190),width=2)
 if i==4:
  d.rounded_rectangle((535,205,686,280),radius=11,fill='#102c3b',outline='#88ead6')
  d.text((561,230),'RUN THE TEST',font=type13,fill='#b7ffed')
 d.text((39,43),'EARTH 2746  /  OBSERVATORY',font=type13,fill='#9fe8d6')
 d.text((39,117),c['label'],font=type13,fill='#75cdc3')
 for k,line in enumerate(textwrap.wrap(c['title'],17)):
  d.text((39,148+k*52),line,font=type43,fill='#ecf8ff')
 d.text((40,318),f'CHAPTER {i+1:02d}  /  05',font=type15,fill='#9db7c3')
 d.rounded_rectangle((29,405,870,484),radius=10,fill='#091723',outline='#2b4c5d')
 line=c['lines'][int(l>=c['duration']/2)]
 d.multiline_text((45,418),'\n'.join(textwrap.wrap(line,78)),font=type15,fill='#f0fbff',spacing=4)
 d.line((40,491,40+int(824*t/offset),491),fill='#93efdb',width=3)
 return im
render(2).save(here/'poster.jpg',quality=91)
cover=render(2).crop((461,96,759,394)).convert('RGBA')
cover.putalpha(alpha.resize(cover.size))
cover.save(here/'globe.png')
proc=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(fps),'-i','-','-an','-c:v','libx264','-preset','veryfast','-crf','22','-pix_fmt','yuv420p','-movflags','+faststart',str(here/'earth2746-picture-cut.mp4')],stdin=subprocess.PIPE)
for k in range(int(offset*fps)):proc.stdin.write(render(k/fps).tobytes())
proc.stdin.close()
if proc.wait():raise SystemExit('Video encoding failed')
