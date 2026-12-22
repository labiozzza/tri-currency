// File decoding and palette reduction are entirely local; the decoder is never
// given a URL, markup, or a type capable of making subresource requests.
export const PHOTO_SIZE=240;
const TEXTURE_LIMIT=172000;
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
  const base=document.createElement('canvas');base.width=base.height=PHOTO_SIZE;
  const hi=base.getContext('2d',{alpha:false,willReadFrequently:true});
  hi.fillStyle='#e9ded6';hi.fillRect(0,0,PHOTO_SIZE,PHOTO_SIZE);hi.imageSmoothingQuality='high';
  const k=(fit==='crop'?Math.max:Math.min)(PHOTO_SIZE/bm.width,PHOTO_SIZE/bm.height);
  const w=bm.width*k,h=bm.height*k;hi.drawImage(bm,(PHOTO_SIZE-w)/2,(PHOTO_SIZE-h)/2,w,h);
  const detail=hi.getImageData(0,0,PHOTO_SIZE,PHOTO_SIZE).data;
  // Exact block averaging derives puzzle cells from the very same 6×6
  // subpixels that will become the visible surface of each logical grain.
  const low=new Uint8ClampedArray(40*40*4),tile=PHOTO_SIZE/40;
  for(let y=0;y<40;y++)for(let x=0;x<40;x++){
   const index=(y*40+x)*4;
   const sums=[0,0,0];
   for(let dy=0;dy<tile;dy++)for(let dx=0;dx<tile;dx++){
    const off=((y*tile+dy)*PHOTO_SIZE+x*tile+dx)*4;
    for(let c=0;c<3;c++)sums[c]+=detail[off+c];
   }
   for(let c=0;c<3;c++)low[index+c]=Math.round(sums[c]/(tile*tile));
   low[index+3]=255;
  }
  return {low,detail};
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
 const size=PHOTO_SIZE,s=sample.detail,tile=size/40,canvas=document.createElement('canvas');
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
 let texture=canvas.toDataURL('image/webp',.9);
 if(!safeTexture(texture))texture=canvas.toDataURL('image/jpeg',.88);
 // Browser-local processed raster only. Never persist the source, metadata,
 // file name, pixel array or resolution. Bounds keep a six-photo album modest.
 if(!safeTexture(texture))texture=null;
 return texture;
}
export function makePhoto(sample,wanted,detail='natural'){
 const model=reducePhoto(sample,wanted);
 if(detail==='mosaic'||!sample?.detail)return model;
 const texture=soften(sample,model,detail==='sand'?.17:.045);
 return texture?{...model,texture,appearance:detail==='sand'?'sand':'natural'}:model;
}
const decodeCache=new Map();
export function decodedPhoto(texture){
 if(!safeTexture(texture))return Promise.resolve(null);
 if(!decodeCache.has(texture)){
  const record={value:null,promise:null};
  record.promise=new Promise(resolve=>{
   const img=new Image();img.onload=()=>{record.value=img.width===PHOTO_SIZE&&img.height===PHOTO_SIZE?img:null;resolve(record.value)};
   img.onerror=()=>resolve(null);img.src=texture;
  });decodeCache.set(texture,record);
  if(decodeCache.size>10)decodeCache.delete(decodeCache.keys().next().value);
 }
 return decodeCache.get(texture).promise;
}
export const photoBitmap=texture=>decodeCache.get(texture)?.value??null;
export const forgetPhoto=texture=>{if(texture)decodeCache.delete(texture)};
const previews=new WeakMap();
export function photoPreview(c,data){
 const token={};previews.set(c,token);
 c.width=c.height=safeTexture(data.texture)?PHOTO_SIZE:40;
 const q=c.getContext('2d');
 const unit=c.width/40;
 for(let x=0;x<40;x++)for(let y=0;y<40;y++){q.fillStyle=data.pal[data.art[x][y]];q.fillRect(x*unit,y*unit,unit,unit)}
 if(safeTexture(data.texture))void decodedPhoto(data.texture).then(img=>{
  if(img&&previews.get(c)===token)q.drawImage(img,0,0,c.width,c.height);
 });
}
