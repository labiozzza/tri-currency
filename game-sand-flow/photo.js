// File decoding and palette reduction are entirely local; the decoder is never
// given a URL, markup, or a type capable of making subresource requests.
export const PHOTO_SIZE=960;
// Base64 plus JSON and saves for 6 albums stays comfortably below 5 MiB.
const TEXTURE_LIMIT=510000;
export const safeTexture=value=>typeof value==='string'&&value.length<=TEXTURE_LIMIT&&/^data:image\/(?:webp|jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/.test(value);
export async function samplePhoto(file,fit='fit'){
 if(!file||file.size<12||file.size>20*1024**2)throw Error('Выбери PNG, JPEG или WebP до 20 МБ.');
 const s=new Uint8Array(await file.slice(0,16).arrayBuffer());
 const ascii=(a,b)=>String.fromCharCode(...s.slice(a,b));let mime;
 if(s[0]===137&&ascii(1,4)==='PNG'&&s[4]===13&&s[5]===10&&s[6]===26&&s[7]===10)mime='image/png';
 if(s[0]===255&&s[1]===216&&s[2]===255)mime='image/jpeg';
 if(ascii(0,4)==='RIFF'&&ascii(8,12)==='WEBP')mime='image/webp';
 if(!mime)throw Error('Этот формат не поддерживается. Выбери PNG, JPEG или WebP.');
 let bm;try{bm=await createImageBitmap(file.slice(0,file.size,mime))}catch{throw Error('Не удалось прочитать картинку. Попробуй другой файл.')}
 try{
  if(bm.width*bm.height>40e6)throw Error('Фото больше 40 Мп. Уменьши его и попробуй снова.');
  const source=(fit==='crop'?Math.min:Math.max)(bm.width,bm.height);
  const size=Math.max(40,Math.min(PHOTO_SIZE,Math.floor(source/40)*40));
  const base=document.createElement('canvas');base.width=base.height=size;
  const hi=base.getContext('2d',{alpha:false,willReadFrequently:true});
  hi.fillStyle='#e9ded6';hi.fillRect(0,0,size,size);hi.imageSmoothingQuality='high';
  const k=(fit==='crop'?Math.max:Math.min)(size/bm.width,size/bm.height);
  const w=bm.width*k,h=bm.height*k;hi.drawImage(bm,(size-w)/2,(size-h)/2,w,h);
  const detail=hi.getImageData(0,0,size,size).data;
  // Exact area average: every puzzle cell maps to the same integer square
  // of the displayed image, whatever its adaptive resolution.
  const low=new Uint8ClampedArray(40*40*4),tile=size/40;
  for(let y=0;y<40;y++)for(let x=0;x<40;x++){
   const index=(y*40+x)*4;let r=0,g=0,b=0;
   for(let dy=0;dy<tile;dy++)for(let dx=0;dx<tile;dx++){
    const off=((y*tile+dy)*size+x*tile+dx)*4;
    r+=detail[off];g+=detail[off+1];b+=detail[off+2];
   }
   low[index]=r/(tile*tile);low[index+1]=g/(tile*tile);low[index+2]=b/(tile*tile);low[index+3]=255;
  }
  return {low,detail,size,base};
 } finally{bm.close()}
}
const norm=n=>{n/=255;return n<=.04045?n/12.92:((n+.055)/1.055)**2.4};
function lab(r,g,b){
 r=norm(r);g=norm(g);b=norm(b);
 const l=Math.cbrt(.41222147*r+.53633254*g+.05144599*b),m=Math.cbrt(.2119035*r+.68069955*g+.10739696*b),s=Math.cbrt(.08830246*r+.28171884*g+.6299787*b);
 return [.21045426*l+.79361779*m-.00407205*s,1.9779985*l-2.42859221*m+.45059371*s,.02590404*l+.78277177*m-.80867577*s];
}
const distance=(a,b)=>(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2;
export function reducePhoto(bytes,wanted){
 bytes=bytes?.low??bytes;wanted=Math.max(3,Math.min(9,wanted|0));
 const pixels=Array.from({length:1600},(_,i)=>[bytes[i*4],bytes[i*4+1],bytes[i*4+2]]);
 const labs=pixels.map(p=>lab(...p)), total=[0,0,0];for(const p of labs)for(let a=0;a<3;a++)total[a]+=p[a]/labs.length;
 let centers=[labs.reduce((a,b)=>distance(a,total)<=distance(b,total)?a:b)];
 while(centers.length<wanted){
  let best=-1, far=-1;
  for(let i=0;i<labs.length;i++){const n=Math.min(...centers.map(c=>distance(c,labs[i])));if(n>far){far=n;best=i}}
  if(far<.00215)break;centers.push(labs[best]);
 }
 const assign=p=>centers.reduce((best,c,j)=>distance(c,p)<distance(centers[best],p)?j:best,0);
 let bins;
 for(let t=0;t<12;t++){
  bins=Array.from({length:centers.length},()=>[]);
  labs.forEach((p,i)=>bins[assign(p)].push(i));
  centers=centers.map((centre,j)=>bins[j].length?bins[j].reduce((q,i)=>q.map((n,a)=>n+labs[i][a]/bins[j].length),[0,0,0]):centre);
 }
 for(let i=centers.length-1;i>0;i--)if(centers.slice(0,i).some(c=>distance(c,centers[i])<.0020))centers.splice(i,1);
 bins=Array.from({length:centers.length},()=>[]);labs.forEach((p,i)=>bins[assign(p)].push(i));
 const used=bins.filter(b=>b.length);
 const colors=used.map(bin=>bin.reduce((q,i)=>q.map((n,a)=>n+pixels[i][a]/bin.length),[0,0,0]).map(Math.round));
 const art=Array.from({length:40},()=>Array(40));used.forEach((bin,k)=>bin.forEach(i=>{art[i%40][Math.floor(i/40)]=k}));
 return {art,pal:colors.map(c=>'#'+c.map(n=>n.toString(16).padStart(2,'0')).join(''))};
}
function soften(sample,model,strength){
 const size=sample.size,s=sample.detail,tile=size/40,canvas=document.createElement('canvas');
 canvas.width=canvas.height=size;
 const ctx=canvas.getContext('2d',{alpha:false}),frame=ctx.createImageData(size,size),dst=frame.data,
  palette=model.pal.map(h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)));
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=4*(y*size+x),r=s[i],g=s[i+1],b=s[i+2],sw=palette[model.art[x/tile|0][y/tile|0]];
  let a=r*4,c=g*4,d=b*4,n=4;
  for(const j of [x?i-4:i,x<size-1?i+4:i,y?i-size*4:i,y<size-1?i+size*4:i]){
   // Average nearly identical neighboring samples; don't smear a dark lash
   // into a cheek or a hair edge, and never paint a far-off swatch onto skin.
   if(Math.abs(s[j]-r)+Math.abs(s[j+1]-g)+Math.abs(s[j+2]-b)>18)continue;
   a+=s[j];c+=s[j+1];d+=s[j+2];n++;
  }
  const k=Math.max(0,1-(Math.abs(sw[0]-r)+Math.abs(sw[1]-g)+Math.abs(sw[2]-b))/107)*strength;
  const light=.2126*r+.7152*g+.0722*b,q=(Math.round(light/4)*4-light)*(strength>.1?.60:.34);
  dst[i]=(a/n)*(1-k)+sw[0]*k+q;dst[i+1]=(c/n)*(1-k)+sw[1]*k+q;dst[i+2]=(d/n)*(1-k)+sw[2]*k+q;dst[i+3]=255;
 }
 ctx.putImageData(frame,0,0);
 return canvas;
}
async function encode(canvas){
 // Asynchronous encoding keeps the import controls responsive. On supported
 // browsers WebP retains fine detail without exhausting the local album.
 const max=Math.floor((TEXTURE_LIMIT-40)*.75);
 async function blob(c,type,q){return new Promise(resolve=>c.toBlob(resolve,type,q))}
 const first=await blob(canvas,'image/webp',.96);
 const type=first?.type==='image/webp'?'image/webp':'image/jpeg';
 let image=type==='image/webp'?first:await blob(canvas,type,.94);
 if(!image||image.size>max)image=await blob(canvas,type,.90);
 if(!image||image.size>max)image=await blob(canvas,type,.84);
 if(!image||image.size>max){
  // Pathological high-entropy images get a bounded fallback, never a silent
  // 40px mosaic. Normal camera photos remain at native scale up to 960px.
  const bounded=document.createElement('canvas');bounded.width=bounded.height=Math.min(canvas.width,800);
  const ctx=bounded.getContext('2d',{alpha:false});ctx.imageSmoothingQuality='high';
  ctx.drawImage(canvas,0,0,bounded.width,bounded.height);
  image=await blob(bounded,type,.78);
  if(!image||image.size>max)image=await blob(bounded,type,.65);
 }
 if(!image||image.size>max)throw Error('Не удалось сохранить детали фото. Попробуй менее шумный снимок или режим «Мозаика».');
 const texture=await new Promise((resolve,reject)=>{const f=new FileReader();f.onload=()=>resolve(f.result);f.onerror=reject;f.readAsDataURL(image)});
 if(!safeTexture(texture))throw Error('Не удалось сохранить фото.');
 return texture;
}
const naturalTextures=new WeakMap();
export async function makePhoto(sample,wanted,detail='natural'){
 const model=reducePhoto(sample,wanted);
 if(detail==='mosaic'||!sample?.detail)return model;
 if(detail==='natural'&&!naturalTextures.has(sample))naturalTextures.set(sample,encode(sample.base));
 const texture=await (detail==='sand'?encode(soften(sample,model,.17)):naturalTextures.get(sample));
 return {...model,texture,appearance:detail==='sand'?'sand':'natural'};
}
const decodeCache=new Map();
export function decodedPhoto(texture){
 if(!safeTexture(texture))return Promise.resolve(null);
 if(!decodeCache.has(texture)){
  const record={value:null,promise:null};
  record.promise=new Promise(resolve=>{
   const img=new Image();img.onload=()=>{record.value=img.width===img.height&&img.width>=40&&img.width<=PHOTO_SIZE&&img.width%40===0?img:null;resolve(record.value)};
   img.onerror=()=>resolve(null);img.src=texture;
  });decodeCache.set(texture,record);
  if(decodeCache.size>4)decodeCache.delete(decodeCache.keys().next().value);
 }
 return decodeCache.get(texture).promise;
}
export const photoBitmap=texture=>decodeCache.get(texture)?.value??null;
export const forgetPhoto=texture=>{if(texture)decodeCache.delete(texture)};
const previews=new WeakMap();
export function photoPreview(c,data,thumb=false){
 const token={};previews.set(c,token);
 c.width=c.height=thumb?80:40;
 c.dataset.ready='false';
 function fill(){
  const q=c.getContext('2d'),unit=c.width/40;
  for(let x=0;x<40;x++)for(let y=0;y<40;y++){q.fillStyle=data.pal[data.art[x][y]];q.fillRect(x*unit,y*unit,unit,unit)}
 }
 fill();
 if(safeTexture(data.texture))void decodedPhoto(data.texture).then(img=>{
  if(previews.get(c)!==token)return;
  if(img){if(!thumb)c.width=c.height=img.width;const q=c.getContext('2d');q.imageSmoothingQuality='high';q.drawImage(img,0,0,c.width,c.height)}
  c.dataset.ready='true';
 });
 else c.dataset.ready='true';
}
