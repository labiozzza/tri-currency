// File decoding and palette reduction are entirely local; the decoder is never
// given a URL, markup, or a type capable of making subresource requests.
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
  const tile=document.createElement('canvas');tile.width=tile.height=40;
  const c=tile.getContext('2d');c.fillStyle='#e9d9cc';c.fillRect(0,0,40,40);c.imageSmoothingQuality='high';
  const size=(fit==='crop'?Math.max:Math.min)(40/bm.width,40/bm.height);
  const w=bm.width*size,h=bm.height*size;c.drawImage(bm,(40-w)/2,(40-h)/2,w,h);
  return c.getImageData(0,0,40,40).data;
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
export function photoPreview(c,data){
 const q=c.getContext('2d');q.clearRect(0,0,40,40);
 for(let x=0;x<40;x++)for(let y=0;y<40;y++){q.fillStyle=data.pal[data.art[x][y]];q.fillRect(x,y,1,1)}
}
