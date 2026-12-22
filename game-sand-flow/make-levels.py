"""Turn ten original generated contact-sheet illustrations into sand mosaics."""
from PIL import Image, ImageEnhance
import json, pathlib, sys
im = Image.open(sys.argv[1]).convert('RGB')
w,h=im.size
palcounts=[3,4,4,5,6,6,7,8,8,9]
names=['Солнце','Подсолнух','Клубника','Котёнок','Радуга','Рыбка кои','Ракушка','Планета','Сова','Маяк']
out=pathlib.Path(__file__).parent/'levels';out.mkdir(exist_ok=True)
sheet=Image.new('RGB',(500,200))
def distance(a,b):return sum((x-y)**2*weight for x,y,weight in zip(a,b,[.7,1,.55]))
for j,name in enumerate(names):
 x,y=j%5,j//5
 bounds=(round(w*x/5)+2,round(h*y/2)+2,round(w*(x+1)/5)-2,round(h*(y+1)/2)-2)
 src=ImageEnhance.Color(im.crop(bounds)).enhance(1.12).resize((40,40), Image.Resampling.LANCZOS)
 rgb=src.quantize(colors=24,method=Image.Quantize.MEDIANCUT)
 raw=rgb.getpalette(); hist=sorted(rgb.getcolors(),reverse=True)
 cand=[(n,tuple(raw[k*3:k*3+3])) for n,k in hist if n>4]
 colors=[cand.pop(0)[1]]
 while len(colors)<palcounts[j] and cand:
  cand.sort(key=lambda nc:min(distance(nc[1],q) for q in colors)*(nc[0]+10)**.34,reverse=True)
  colors.append(cand.pop(0)[1])
 def assign(px):return min(range(len(colors)),key=lambda k:distance(px,colors[k]))
 art=[[assign(src.getpixel((x,y))) for y in range(40)]for x in range(40)]
 mosaic=Image.new('RGB',(40,40))
 for x,col in enumerate(art):
  for y,c in enumerate(col):mosaic.putpixel((x,y),colors[c])
 mosaic.save(out/f'{j+1}.png')
 sheet.paste(mosaic.resize((100,100),Image.Resampling.NEAREST),(100*(j%5),100*(j//5)))
 (out/f'{j+1}.json').write_text(json.dumps({'name':name,'pal':['#%02x%02x%02x'%c for c in colors],'art':art},ensure_ascii=False,separators=(',',':')))
sheet.resize((1000,400),Image.Resampling.NEAREST).save('/tmp/sand-ten-art.png')
