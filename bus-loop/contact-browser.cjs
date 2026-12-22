const {chromium}=require(process.env.PLAYWRIGHT_REQUIRE||'playwright'),fs=require('node:fs/promises'),assert=require('node:assert/strict');
const url=process.env.BUS_URL||'http://127.0.0.1:42925/bus-loop/',out=process.env.EVIDENCE;
(async()=>{const b=await chromium.launch({channel:'chrome'});try{
for(const [width,height,reduced] of [[390,844,false],[320,568,false],[320,568,true]]){
 const p=await b.newPage({viewport:{width,height},hasTouch:true,reducedMotion:reduced?'reduce':'no-preference'});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{
  const Native=window.AudioContext;
  window.AudioContext=class extends Native{
   constructor(){super();window.mic=this.createMediaStreamDestination();window.dest=this.destination}
  };
  const connect=AudioNode.prototype.connect;
  AudioNode.prototype.connect=function(dest,...args){
   if(dest===window.dest)connect.call(this,window.mic,...args);
   return connect.call(this,dest,...args);
  };
  window.fxs=[];window.contactFrame=null;window.joltFrame=null;window.retreatFrame=null;
  function frame(t){
   const c=document.querySelector('canvas'),hits=JSON.parse(c?.dataset.contact||'[]');
   for(const f of hits.filter(f=>f.id===14&&f.blockedId===19)){
    fxs.push({...f,shake:+c.dataset.shake});
    if(!contactFrame&&f.t>=0&&f.gap<.15)window.contactFrame=c.toDataURL().split(',')[1];
    if(!joltFrame&&f.t>2&&f.obstacle>1)window.joltFrame=c.toDataURL().split(',')[1];
    if(!retreatFrame&&f.t>8&&f.driver<-.5)window.retreatFrame=c.toDataURL().split(',')[1];
   }
   requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.startProof=()=>{
   const stream=document.querySelector('canvas').captureStream(30);
   mic.stream.getTracks().forEach(track=>stream.addTrack(track));window.rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8,opus'});const parts=[];
   rec.ondataavailable=e=>parts.push(e.data);
   window.finish=new Promise(resolve=>rec.onstop=()=>{const f=new FileReader();f.onloadend=()=>resolve(f.result.split(',')[1]);f.readAsDataURL(new Blob(parts,{type:'video/webm'}));});rec.start();
  };
 });
 await p.goto(url);await p.getByRole('button',{name:'Начать',exact:true}).click();await p.waitForFunction(()=>navigator.serviceWorker.controller);
 const box=await p.locator('canvas').boundingBox(),xy=(l,j)=>[box.x+box.width*(49+l*67)/432,box.y+box.height*(447+j*47)/690];
 await p.getByRole('button',{name:'Звук',exact:true}).click();
 const before=await p.evaluate(()=>document.querySelector('canvas').toDataURL().split(',')[1]);
 if(width===390&&out){await p.evaluate(()=>startProof());await p.waitForTimeout(280);}
 await p.touchscreen.tap(...xy(2,3));
 await p.waitForFunction(()=>window.contactFrame);
 await p.waitForFunction(()=>+document.querySelector('canvas').dataset.probe===0);
 const state=await p.evaluate(()=>JSON.parse(localStorage.getItem('bus-loop-stadium-v3-run-v5')).run);
 assert.equal(state.q[2][3].id,14);assert.equal(state.q[3][3].id,19);
 const [contact,jolt,retreat,rows,returned]=await p.evaluate(()=>[contactFrame,joltFrame,retreatFrame,fxs,document.querySelector('canvas').toDataURL().split(',')[1]]);
 const hit=rows.find(f=>f.t>=0&&f.gap<.15);
 assert(hit&&hit.physicalGap>1&&hit.gap<.01);
 assert.equal(rows.some(f=>f.obstacle>1),!reduced);
 assert.equal(rows.some(f=>Math.abs(f.shake)>.1),!reduced);
 assert(retreat&&rows.some(f=>f.driver< -1&&f.gap>1));
 assert.deepEqual(errors,[]);
 console.log('Chrome actual adjacent right,',width,height,{reduced,impact:hit,peakJolt:Math.max(...rows.map(x=>x.obstacle)),peakShake:Math.max(...rows.map(x=>Math.abs(x.shake)))});
 if(out&&!reduced)for(const [name,data] of Object.entries({before,contact,jolt,retreat,returned}))await fs.writeFile(out+'/'+width+'-'+name+'.png',Buffer.from(data,'base64'));
 if(width===390&&out){
  await p.waitForTimeout(420);
  const webm=await p.evaluate(async()=>{rec.stop();return finish});await fs.writeFile(out+'/contact.webm',Buffer.from(webm,'base64'));
 }
 await p.close();
}
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
