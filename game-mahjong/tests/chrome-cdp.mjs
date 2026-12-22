import {spawn} from 'node:child_process';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import os from 'node:os';import path from 'node:path';
export const sleep=ms=>new Promise(r=>setTimeout(r,ms));
export async function launch() {
 const dir=await mkdtemp(path.join(os.tmpdir(),'chrome-2048-lifecycle-'));
 const proc=spawn(process.env.CHROME_PATH || (process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':process.platform==='win32'?'C:/Program Files/Google/Chrome/Application/chrome.exe':'/usr/bin/google-chrome'),
  ['--user-data-dir='+dir,'--remote-debugging-port=0','--no-first-run','--no-default-browser-check','--disable-extensions','about:blank'],
  {stdio:'ignore'});
 let endpoint;
 for(let i=0;i<200;i++){try{const [port,ws]=(await readFile(path.join(dir,'DevToolsActivePort'),'utf8')).trim().split('\n');endpoint='ws://127.0.0.1:'+port+ws;break}catch{await sleep(100)}}
 if(!endpoint)throw new Error('Chrome failed to start');
 const ws=new WebSocket(endpoint);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
 let id=0;const pending=new Map(),listeners=[];
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);if(!p)return;pending.delete(m.id);m.error?p.reject(new Error(JSON.stringify(m.error))):p.resolve(m.result)}else for(const f of listeners)f(m)};
 function send(method,params={},sessionId){return new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});ws.send(JSON.stringify({id:n,method,params,...(sessionId?{sessionId}:{})}))})}
 async function target(url='about:blank',browserContextId){
  const {targetId}=await send('Target.createTarget',{url,...(browserContextId?{browserContextId}:{})});
  const {sessionId}=await send('Target.attachToTarget',{targetId,flatten:true});
  const cmd=(m,p={})=>send(m,p,sessionId);
  await cmd('Page.enable');await cmd('Runtime.enable');
  const evaluate=async expression=>{const r=await cmd('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw new Error(r.exceptionDetails.text+' '+r.exceptionDetails.exception?.description);return r.result.value};
  return {targetId,sessionId,cmd,evaluate,activate:()=>send('Target.activateTarget',{targetId}),close:()=>send('Target.closeTarget',{targetId})};
 }
 return {send,target,on:f=>listeners.push(f),close:async()=>{try{await send('Browser.close')}catch{}ws.close();await sleep(500);await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:200})}};
}
