"""Pack the approved ImageGen handoff. No new source art generated here.
Usage: python3 pack-art.py /path/to/td-art. Pillow required."""
from pathlib import Path
from PIL import Image, ImageDraw
import json, sys
src=Path(sys.argv[1]).resolve()
out=Path(__file__).resolve().parent/'assets'
raw=json.loads((src/'manifest.json').read_text())
merged={'backgrounds':{},'towers':{},'units':{},'effects':{},'sprites':{},'provenance':raw['provenance']}
def convert(k,entry,group):
    file=src/entry['path']; im=Image.open(file); name=f'art/{group}/{k}.webp'
    path=out/name; path.parent.mkdir(parents=True,exist_ok=True)
    if group=='biomes':
        im=im.convert('RGB');im.thumbnail((1280,960));im.save(path,format='WEBP',quality=86,method=4)
    else:
        im=im.convert('RGBA');im.thumbnail((288,288));im.save(path,format='WEBP',quality=90,method=4,alpha_quality=100,exact=True)
    return {'file':name,'anchor':entry.get('anchor',[.5,.9])}
for field,group in [('biomes','backgrounds'),('towers','towers'),('units','units'),('effects','effects')]:
    for k,v in raw[field].items():
        merged[group][k]=convert(k,v,field)
for animal,states in raw.get('animations',{}).items():
    if not states: continue
    allframes=[(key,frame) for key,frames in states.items() for frame in frames]
    if not allframes: continue
    w,h=max(v['width'] for _,v in allframes)+4,max(v['height'] for _,v in allframes)+4
    cols=min(6,len(allframes));rows=(len(allframes)+cols-1)//cols
    atlas=Image.new('RGBA',(w*cols,h*rows))
    dest=f'art/atlases/{animal}.webp';path=out/dest;path.parent.mkdir(parents=True,exist_ok=True)
    config={}
    for i,(key,frame) in enumerate(allframes):
        im=Image.open(src/frame['path']).convert('RGBA')
        x,y=(i%cols)*w+2,(i//cols)*h+2
        atlas.paste(im,(x,y))
        config.setdefault(key,[]).append({'file':dest,'rect':[x,y,*im.size],'anchor':frame.get('anchor',[.5,.9])})
    atlas.save(path,format='WEBP',quality=90,method=4,alpha_quality=100,exact=True)
    merged['units'].setdefault(animal,{})['states']=config
if 'bolt' not in merged['effects'] and 'arrow' in merged['effects']: merged['effects']['bolt']=merged['effects']['arrow']
(out/'art.json').write_text(json.dumps(merged,indent=2,ensure_ascii=False)+'\n')
im=Image.open(src/raw['towers']['sun']['path']).convert('RGBA');im.thumbnail((324,324),Image.Resampling.LANCZOS)
icon=Image.new('RGBA',(512,512),'#243934');d=ImageDraw.Draw(icon)
d.rounded_rectangle((32,32,480,480),radius=101,fill='#354d42',outline='#d3af70',width=8)
d.ellipse((91,91,421,421),outline='#9e8e64',width=3)
icon.alpha_composite(im,((512-im.width)//2,(512-im.height)//2))
for n in (192,512):
    icon.resize((n,n),Image.Resampling.LANCZOS).convert('RGB').save(out/f'icon-{n}.png',optimize=True)
