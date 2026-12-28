(function(root){
'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const PLAYER={halfW:.104,halfD:18,stand:145,slide:44};
const SHAPES={barrier:{w:.35,len:72,h:44},van:{w:.36,len:230,h:105},truck:{w:.39,len:310,h:106},ramp:{w:.37,len:360,h:106},arch:{w:.37,len:90,h:122},roofbox:{w:.22,len:46,h:30}};
function shape(r){return SHAPES[r.type]||null;}
function body(s){return {x:s.x,y:s.height||0,h:s.slide>0?PLAYER.slide:PLAYER.stand};}
function platformHeight(r,z){const b=shape(r);if(!b)return 0;return r.type==='ramp'?clamp((z-r.z)/b.len,0,1)*b.h:r.type==='truck'?b.h:0}
function supports(r,x,z=0){const b=shape(r);return b&&(r.type==='ramp'||r.type==='truck')&&Math.abs(x-r.lane)<=b.w-PLAYER.halfW*.45&&z>=r.z-2&&z<=r.z+b.len+2;}
function surfaceAt(rows,x,z=0){let best=0;for(let r of rows)if(supports(r,x,z))best=Math.max(best,platformHeight(r,z));return best;}
function solids(r){const b=shape(r);if(!b||r.type==='ramp')return[];const y=r.height||0;
 if(r.type==='arch')return [{x:r.lane-b.w+.038,w:.038,y,h:b.h,z:r.z,len:b.len},{x:r.lane+b.w-.038,w:.038,y,h:b.h,z:r.z,len:b.len},{x:r.lane,w:b.w,y:y+57,h:b.h-57,z:r.z,len:b.len}];
 return [{x:r.lane,w:b.w,y,h:b.h,z:r.z,len:b.len}];
}
function overlapsSolid(b,c){return Math.abs(b.x-c.x)<c.w+PLAYER.halfW&&c.z<PLAYER.halfD&&c.z+c.len>-PLAYER.halfD&&b.y<c.y+c.h-.8&&b.y+b.h>c.y+.8;}
function collides(s,r){
 // The runner's actual foot contact is on a connected access ramp; the front
 // of its capsule must not collide with the continuous ramp-to-truck seam.
 if(r.type==='truck'&&r.z>=0&&r.z<PLAYER.halfD&&s.grounded&&s.rows.some(q=>q.type==='ramp'&&supports(q,s.x)&&Math.abs(q.z+shape(q).len-r.z)<3))return false;
 return solids(r).some(c=>overlapsSolid(body(s),c));
}
function advanceHeight(s,dt){
 const old=s.height||0,prevGround=s.support||0,next=surfaceAt(s.rows,s.x);
 if(s.grounded){
  const maxRampInc=Math.max(2,(s.speed||485)*dt*106/360+2.5);
  if(next>0&&next<=old+maxRampInc){s.height=next;s.support=next;s.vy=0;return}
  if(next===0&&prevGround===0){s.height=0;s.support=0;s.vy=0;return}
  s.grounded=false;s.vy=0;
 }
 s.vy=(s.vy||0)-1180*dt;
 s.height=old+s.vy*dt;
 if(s.vy<=0&&old>=next-.8&&s.height<=next){s.height=next;s.support=next;s.vy=0;s.grounded=true;}
 if(s.height<=0){s.height=0;s.support=0;s.vy=0;s.grounded=true}
}
function startJump(s){if(!s.grounded||s.slide>0)return false;s.vy=550;s.grounded=false;s.jump=.94;return true;}
function coinOverlap(s,r){return Math.abs(s.x-r.lane)<.20&&Math.abs((s.height||0)-(r.height||0))<54&&Math.abs(r.z)<65}
function magnetRange(s,r){return Math.abs(r.z)<540&&Math.abs((s.height||0)-(r.height||0))<175;}
function magnetStep(r,dt){r.flight=Math.min(1,(r.flight||0)+dt/.42);return r.flight>=1}
root.RunnerPhysics={PLAYER,SHAPES,clamp,shape,body,platformHeight,supports,surfaceAt,solids,collides,advanceHeight,startJump,coinOverlap,magnetRange,magnetStep};
})(typeof globalThis!=='undefined'?globalThis:this);
