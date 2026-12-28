(function(root){
'use strict';
const TAU=Math.PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t,smooth=t=>t*t*(3-2*t),ink='#263943';
const mix=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));
function rounded(c,x,y,w,h,r,fill,stroke){r=Math.min(r,w/2,h/2);c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.stroke()}}
function poly(c,pts,fill,stroke,w=1){c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}}
function ellipse(c,x,y,rx,ry,fill,stroke,w=1){c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}}
function line(c,pts,col,width){c.strokeStyle=col;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.beginPath();pts.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.stroke()}
function path(c,draw,col,stroke,w=1.8){c.beginPath();draw(c);c.closePath();c.fillStyle=col;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.lineJoin='round';c.stroke()}}
// A shoe has a real 3D heel, toe, outsole and upper. Longitudinal +Z always points down the street.
const SHOE_OUTLINE=[[-5.5,-11],[-8,-7],[-8.5,2],[-9.7,14],[-8,21],[-4.7,25],[0,26],[4.7,25],[8,21],[9.7,14],[8.5,2],[8,-7],[5.5,-11],[0,-12]];
function pitchFor(f,kind,t){
 if(kind==='slide')return .17;
 if(kind==='jump')return -.46*Math.sin(Math.PI*clamp(t,0,1));
 if(f<.48){
  const u=f/.48;
  if(u<.18)return lerp(.17,0,smooth(u/.18));
  if(u>.62)return lerp(0,-.63,smooth((u-.62)/.38));
  return 0;
 }
 const u=(f-.48)/.52,keys=[[0,-.63],[.17,-1.22],[.39,-1.08],[.64,-.45],[.86,.14],[1,.17]];
 for(let i=1;i<keys.length;i++)if(u<=keys[i][0])return lerp(keys[i-1][1],keys[i][1],smooth((u-keys[i-1][0])/(keys[i][0]-keys[i-1][0])));
 return .17;
}
function shoeFrame(foot,pitch){
 const c=Math.cos(pitch),s=Math.sin(pitch),soleMin=Math.min(...SHOE_OUTLINE.map(p=>p[1]*s));
 const at=(x,y,z)=>[foot[0]+x,foot[1]-soleMin+y*c+z*s,foot[2]+z*c-y*s];
 const sole=SHOE_OUTLINE.map(p=>at(p[0],0,p[1])),lo=Math.min(...sole.map(p=>p[1]));
 const touching=sole.filter(p=>p[1]<lo+.8),contact=touching[0].map((_,i)=>touching.reduce((sum,p)=>sum+p[i],0)/touching.length);
 return {pitch,at,ankle:at(0,11,-3),toe:at(0,0,25),heel:at(0,0,-11),soleMinY:lo,contact};
}
function pose(phase,kind,t,drift,travel=1){
  const swing=side=>((phase+(side<0?0:.5))%1+1)%1;
  // 48% planted, 52% recovery/flight. Stance foot remains on road plane.
  const legs={}; let body=79+2.0*Math.cos(phase*TAU*2);let lean=12,hipZ=0,armLift=0,torsoH=49;
  if(kind==='jump'){const u=clamp(t,0,1),rise=Math.sin(Math.PI*u);body=79+rise*9;lean=9;armLift=rise;}
  if(kind==='slide'){const u=clamp(t,0,1),v=Math.min(1,u/.17,(1-u)/.21);body=79-64*smooth(v);lean=12-6*smooth(v);hipZ=-12*smooth(v);torsoH=49-20*smooth(v)}
  for(let side of [-1,1]){
    let f=swing(side),contact=f<.48;let k=(f-.48)/.52,fy,fz;const reach=34+5*clamp(travel,0,1);
    if(contact){fy=0;fz=lerp(reach,-reach,f/.48)}
    else {fy=37*Math.sin(Math.PI*k);fz=lerp(-reach,reach,smooth(k))}
    let foot=[side*12,fy,fz],hip=[side*12,body,hipZ+side*2.2*Math.sin(phase*TAU)];
    if(kind==='jump'){let rise=Math.sin(Math.PI*clamp(t,0,1));foot=[side*12,8+38*rise,side*9+8*rise];contact=false}
    if(kind==='slide'){let v=Math.min(1,t/.17,(1-t)/.21);v=smooth(clamp(v,0,1));foot=[side*(12+9*v),0,lerp(fz,side<0?40:60,v)];contact=v>.95}
    // Sagittal 2-bone IK, fixed thigh/shin length. Knee points forward.
    let pitch=pitchFor(f,kind,t),shoe=shoeFrame(foot,pitch),ankle=shoe.ankle;
    let dx=ankle[0]-hip[0],dy=ankle[1]-hip[1],dz=ankle[2]-hip[2],d=Math.hypot(dx,dy,dz),a=44,b=43;
    if(d>a+b-1){let q=(a+b-1)/d,shift=[dx*(q-1),dy*(q-1),dz*(q-1)];foot=foot.map((v,i)=>v+shift[i]);shoe=shoeFrame(foot,pitch);ankle=shoe.ankle;dx=ankle[0]-hip[0];dy=ankle[1]-hip[1];dz=ankle[2]-hip[2];d=Math.hypot(dx,dy,dz);contact=false}
    d=Math.max(d,.001);let along=(a*a-b*b+d*d)/(2*d),bend=Math.sqrt(Math.max(0,a*a-along*along));
    let n=[dx/d,dy/d,dz/d],perp=[-n[2]*n[0],-n[2]*n[1],1-n[2]*n[2]],mag=Math.hypot(...perp)||1;let knee=hip.map((v,i)=>v+n[i]*along+perp[i]/mag*bend);
    // Real running arm pendulum: the upper arm travels behind the shoulder and back to neutral.
    // Keep elbows near body, flexed approximately 90 degrees; fists stay between waist and low chest.
    let armPhase=-Math.cos(TAU*f),theta=-.55+.37*armPhase+armLift*.30,foreAngle=theta+1.53;
    let shoulder=[side*24,body+torsoH-3+side*.65*Math.sin(phase*TAU),hipZ+lean+side*1.2*Math.sin(phase*TAU)];
    let elbow=[side*31,shoulder[1]-34*Math.cos(theta),shoulder[2]+34*Math.sin(theta)];
    let hand=[side*25,elbow[1]-22*Math.cos(foreAngle),elbow[2]+22*Math.sin(foreAngle)];
    if(kind==='slide'){let v=smooth(clamp(Math.min(t/.17,(1-t)/.21),0,1));elbow=mix(elbow,[side*29,body+4,hipZ+4],v);hand=mix(hand,[side*30,body+5,hipZ+18],v)}
    legs[side]={hip,knee,foot,ankle,shoePitch:pitch,shoeHeel:shoe.heel,shoeToe:shoe.toe,soleMinY:shoe.soleMinY,shoulder,elbow,hand,contact,f};
  }
  return {legs,body,hipZ,lean,torsoH,drift:drift||0};
}
function runner(c,x,y,jump,phase,kind,t,drift,speed){
 c.save();c.translate(x,y-jump);c.scale(1.04,1.04);const a=pose(phase,kind,t,drift,(speed-365)/485);
 const twist=Math.sin(phase*TAU)*2.6;
 const reach=34+5*clamp((speed-365)/485,0,1),cadence=1.9+(speed-365)/430,depthScale=(2*(900-100-270)/1600*speed*.48)/(2*reach*1.04*cadence);
 const map=p=>[p[0]*(1-.00145*p[2])+(p[1]/130)*drift*7,-p[1]-p[2]*depthScale];
 const P={};for(let side of [-1,1]){const d=a.legs[side];P[side]={};for(let k of ['hip','knee','foot','ankle','shoulder','elbow','hand'])P[side][k]=map(d[k]);}
 const limb=(p,q,r,col,hi,radii)=>{let v=[q[0]-p[0],q[1]-p[1]],len=Math.hypot(...v)||1,n=[-v[1]/len,v[0]/len],z=[r[0]-q[0],r[1]-q[1]],l=Math.hypot(...z)||1,m=[-z[1]/l,z[0]/l];
  const b=(p,n,k)=>[p[0]+n[0]*k,p[1]+n[1]*k],a1=b(p,n,radii[0]),a2=b(q,n,radii[1]),a3=b(q,m,radii[1]),a4=b(r,m,radii[2]),b4=b(r,m,-radii[2]),b3=b(q,m,-radii[1]),b2=b(q,n,-radii[1]),b1=b(p,n,-radii[0]);
  path(c,cc=>{cc.moveTo(...a1);cc.quadraticCurveTo(...a2,...a3);cc.lineTo(...a4);cc.quadraticCurveTo(r[0]+m[1]*3,r[1]+m[0]*3,...b4);cc.lineTo(...b3);cc.quadraticCurveTo(...b2,...b1)},col,ink,2.2);
  line(c,[b(p,n,radii[0]*.45),b(q,m,radii[1]*.43),b(r,m,radii[2]*.35)],hi,2.1);
 };
 function shoe(s){
  const d=a.legs[s],frame=shoeFrame(d.foot,d.shoePitch),at=frame.at;
  const outline=SHOE_OUTLINE,n=outline.length;
  const bottom=outline.map(p=>at(p[0],0,p[1])), foam=outline.map(p=>at(p[0]*1.015,3.3,p[1]));
  const upper=outline.map(p=>at(p[0]*.81, p[1]<1?11.5:lerp(11.5,6.2,clamp(p[1]/25,0,1)),p[1]*.93));
  const faces=[];
  function face(pts,fill,tag){
   let u=pts[1].map((x,i)=>x-pts[0][i]),v=pts[2].map((x,i)=>x-pts[0][i]);
   let normal=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
   // Rear elevated camera: only physically front-facing surfaces can be visible.
   if(normal[1]*depthScale-normal[2]<=.001)return;
   faces.push({pts,fill,tag,depth:pts.reduce((sum,p)=>sum+depthScale*p[1]-p[2],0)/pts.length});
  }
  face(bottom.slice().reverse(),'#394e4d','sole');
  for(let j=0;j<n;j++){let k=(j+1)%n,heel=(outline[j][1]+outline[k][1])/2<-5;
   face([bottom[j],bottom[k],foam[k],foam[j]],'#eee7cd','foam');
   face([foam[j],foam[k],upper[k],upper[j]],heel?'#d96f52':(s===1?'#e88665':'#d67659'),heel?'heel':'upper');
  }
  const center=at(0,12.5,-3);
  for(let j=0;j<n;j++){let k=(j+1)%n;face([upper[j],upper[k],center],j%2?'#e88f72':'#f1a47f','top')}
  faces.sort((a,b)=>a.depth-b.depth);
  // Smooth ink silhouette, no triangulation wires on the fabric.
  const pts=[...bottom,...foam,...upper,center].map(map).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
  const lower=[],higher=[];
  for(let p of pts){while(lower.length>1&&cross(lower[lower.length-2],lower[lower.length-1],p)<=0)lower.pop();lower.push(p)}
  for(let p of pts.slice().reverse()){while(higher.length>1&&cross(higher[higher.length-2],higher[higher.length-1],p)<=0)higher.pop();higher.push(p)}
  const hull=lower.slice(0,-1).concat(higher.slice(0,-1));poly(c,hull,ink,ink,1.8);
  for(let f of faces){
   let pp=f.pts.map(map);poly(c,pp,f.tag==='top'?'#e88e70':f.fill,null);

   if(f.tag==='sole'){
    // Tread belongs to the real bottom plane and is shown ONLY when the lifted sole faces camera.
    c.save();c.beginPath();pp.forEach((v,i)=>i?c.lineTo(...v):c.moveTo(...v));c.closePath();c.clip();
    let tread=(x,z,w,h,col)=>poly(c,[at(x,0,z),at(x+w,0,z),at(x+w,0,z+h),at(x,0,z+h)].map(map),col);
    tread(-5.9,-9,11.8,6.1,'#a9a88c');
    for(let z=-1;z<24;z+=5.4){tread(-7.3,z,5.6,2.9,'#c2baa0');tread(1.8,z,5.6,2.9,'#c2baa0');}
    line(c,[map(at(0,0,-2)),map(at(0,0,23))],'#8a9380',1);c.restore();
   }
  }
  // The rear heel tab is visible on heel-facing surfaces, never a side-view lacing strip.
  if(Math.cos(d.shoePitch)+depthScale*Math.sin(d.shoePitch)>.14){
   poly(c,[at(-3.8,4.8,-12.1),at(3.8,4.8,-12.1),at(3.8,9.5,-10.3),at(-3.8,9.5,-10.3)].map(map),'#ad4e43',ink,.8);
   line(c,[map(at(-3.1,6.2,-12.4)),map(at(3.1,6.2,-12.4))],'#f5d4af',1.3);
  }
  if(depthScale*Math.cos(d.shoePitch)+Math.sin(d.shoePitch)>.23){
   // One collar seam and two understated fabric seams on physically visible upper surface.
   line(c,[map(at(-5,11.5,-5)),map(at(0,12.5,-3)),map(at(5,11.5,-5))],'#994c45',1.2);
   
   
  }
 }
 function leg(s){let d=P[s],p=a.legs[s].shoePitch,soleVisible=-depthScale*Math.cos(p)-Math.sin(p)>0; if(!soleVisible)shoe(s);limb(d.hip,d.knee,d.ankle,'#395b6c','#7193a0',[11,8.5,5.6]);if(soleVisible)shoe(s)}

 function arm(s){
  let d=P[s],p=d.shoulder,q=d.elbow,r=d.hand;
  limb(p,q,r,s===1?'#dfab7e':'#bd8967',s===1?'#f9c895':'#e5a47d',[7.8,5.8,4.5]);
  // The cuff follows shoulder extension, not a separate floating arm sprite.
  let cuff=[lerp(p[0],q[0],.43),lerp(p[1],q[1],.43)];
  let vx=q[0]-p[0],vy=q[1]-p[1],len=Math.hypot(vx,vy)||1,nx=-vy/len,ny=vx/len;
  path(c,cc=>{cc.moveTo(p[0]+nx*8,p[1]+ny*8);cc.quadraticCurveTo(p[0]+nx*11+vx*.14,p[1]+ny*11+vy*.14,cuff[0]+nx*7,cuff[1]+ny*7);cc.quadraticCurveTo(cuff[0]+vx*.05,cuff[1]+vy*.05,cuff[0]-nx*7,cuff[1]-ny*7);cc.quadraticCurveTo(p[0]-nx*9+vx*.12,p[1]-ny*9+vy*.12,p[0]-nx*8,p[1]-ny*8);cc.quadraticCurveTo(p[0]-vx*.1,p[1]-vy*.1,p[0]+nx*8,p[1]+ny*8)},s===1?'#2d887f':'#21696c',ink,1.7);
  line(c,[[cuff[0]+nx*6,cuff[1]+ny*6],[cuff[0]-nx*6,cuff[1]-ny*6]],'#80b5a2',1.5);
  // Closed runner fist aligned with the actual forearm, with knuckle contour and thumb folded in.
  c.save();c.translate(r[0],r[1]);c.rotate(Math.atan2(r[1]-q[1],r[0]-q[0]));
  path(c,cc=>{cc.moveTo(-5,-4.7);cc.quadraticCurveTo(0,-6.7,5,-5.6);cc.quadraticCurveTo(8,-4.1,8,.2);cc.quadraticCurveTo(7,5.2,3,5.6);cc.lineTo(-4,4.0);cc.quadraticCurveTo(-7,1,-5,-4.7)},s===1?'#f0b98b':'#c8916e',ink,1.55);
  line(c,[[1,-3.4],[4,-2],[4,1]],'#a76d53',.95);line(c,[[-2,3],[2,2.2]],'#a76d53',.9);c.restore();
 }
 if(kind!=='jump')for(let side of [-1,1]){let d=a.legs[side];if(d.contact){let shoe=shoeFrame(d.foot,d.shoePitch),f=map([shoe.contact[0],0,shoe.contact[2]]);ellipse(c,f[0],f[1],9,3.5,'rgba(18,36,43,.38)');}}
 const far=a.legs[-1].foot[2]>a.legs[1].foot[2]?-1:1;leg(far);leg(-far);
 const isRearArm=side=>a.legs[side].elbow[2] < a.hipZ+a.lean-16;
 for(let side of [-1,1])if(!isRearArm(side))arm(side);
 let hip=map([0,a.body,a.hipZ]),chest=map([0,a.body+a.torsoH,a.hipZ+a.lean]),head=map([0,a.body+a.torsoH+(kind==='slide'?17:30),a.hipZ+a.lean+(kind==='slide'?4:2)]);
 // The pelvis overlaps both thigh roots; the torso is aligned to its actual hip anchor.
 ellipse(c,hip[0],hip[1]-4,22,11,'#395968',ink,2);
 line(c,[[head[0],head[1]+12],[chest[0],chest[1]-7]],ink,15);
 line(c,[[head[0],head[1]+12],[chest[0],chest[1]-7]],'#dda778',11);
 // Torso silhouette, shaped jacket, rolled sleeves, separate hood, shadows and fabric folds.
 c.save();c.translate(chest[0],chest[1]);let angle=-Math.atan2(hip[0]-chest[0],hip[1]-chest[1]);if(kind==='slide')angle=clamp(angle,-1.28,1.28);c.rotate(angle);c.scale(1,Math.max(.32,Math.hypot(hip[0]-chest[0],hip[1]-chest[1])/47));
 path(c,cc=>{cc.moveTo(-24,-8);cc.quadraticCurveTo(-36,0,-38,18);cc.lineTo(-24,23);cc.lineTo(-20,47);cc.quadraticCurveTo(-3,55,22,47);cc.lineTo(27,22);cc.lineTo(36,17);cc.quadraticCurveTo(33,1,23,-8);cc.quadraticCurveTo(0,-14,-24,-8)},'#2d887f',ink,2.4);
 path(c,cc=>{cc.moveTo(20,-7);cc.lineTo(32,4);cc.lineTo(35,17);cc.lineTo(25,21);cc.lineTo(21,43);cc.lineTo(-1,48);cc.lineTo(10,33);cc.lineTo(12,8)},'#21686d');
 line(c,[[-23,2],[-32,13],[-25,19]],'#63b4a1',2);line(c,[[24,26],[21,44],[4,48]],'#174d55',1.7);
 // Backpack sits against back, with straps, rounded leather pocket and fasteners.
 path(c,cc=>{cc.moveTo(-17,-7);cc.quadraticCurveTo(-27,8,-23,34);cc.lineTo(-16,37);cc.quadraticCurveTo(-21,8,-9,-5)},'#344855',ink,1.6);
 path(c,cc=>{cc.moveTo(17,-7);cc.quadraticCurveTo(27,8,26,32);cc.lineTo(18,36);cc.quadraticCurveTo(20,7,9,-5)},'#314653',ink,1.6);
 path(c,cc=>{cc.moveTo(-14,-8);cc.bezierCurveTo(-29,-5,-27,22,-22,36);cc.quadraticCurveTo(0,50,22,34);cc.bezierCurveTo(28,19,24,-4,14,-8);cc.quadraticCurveTo(0,-12,-14,-8)},'#e29b4f',ink,2.5);
 path(c,cc=>{cc.moveTo(17,-6);cc.quadraticCurveTo(29,5,22,35);cc.quadraticCurveTo(11,43,-3,42);cc.lineTo(10,30);cc.quadraticCurveTo(20,14,17,-6)},'#b96436');
 path(c,cc=>{cc.moveTo(-15,17);cc.quadraticCurveTo(0,12,17,17);cc.lineTo(17,31);cc.quadraticCurveTo(0,38,-15,30)},'#f0b56b',ink,1.8);
 line(c,[[-14,19],[14,19]],'#79533e',1.6);line(c,[[-17,-3],[-21,12],[-20,27]],'#ffd090',2.7);rounded(c,-7,22,12,6,2,'#f6db9b','#815b43');line(c,[[0,-10],[1,-16],[8,-16]],ink,3);
 c.restore();
 // True posterior view: centered nape, both ear backs, hidden visor on the far side.
 c.save();c.translate(head[0],head[1]);c.rotate((drift||0)*.045+twist*.008);
 ellipse(c,-18,1,4.5,6.2,'#d9a87e',ink,1.6);ellipse(c,18,1,4.5,6.2,'#d9a87e',ink,1.6);
 ellipse(c,0,0,19.7,21.5,'#d3a075',ink,2.1);
 path(c,cc=>{cc.moveTo(-19,-7);cc.quadraticCurveTo(-21,7,-13,13);cc.quadraticCurveTo(0,19,13,13);cc.quadraticCurveTo(21,7,19,-7);cc.quadraticCurveTo(0,-19,-19,-7)},'#403632',ink,1.35);
 line(c,[[-11,11],[0,15],[11,11]],'#765043',1.25);
 path(c,cc=>{cc.moveTo(-21,-8);cc.quadraticCurveTo(-22,-24,-11,-30);cc.quadraticCurveTo(0,-36,11,-30);cc.quadraticCurveTo(22,-24,21,-8);cc.quadraticCurveTo(9,-3,0,-6);cc.quadraticCurveTo(-9,-3,-21,-8)},'#98545a',ink,2.2);
 path(c,cc=>{cc.moveTo(0,-33);cc.quadraticCurveTo(17,-32,20,-17);cc.lineTo(21,-8);cc.quadraticCurveTo(10,-3,0,-6);cc.quadraticCurveTo(8,-13,5,-24)},'#75434b');
 line(c,[[0,-32],[0,-18]],'#c47b77',1.5);line(c,[[-16,-13],[-12,-24],[-7,-29]],'#ce8078',1.8);
 // Rear adjustable strap and opening, centered; no side or front bill.
 path(c,cc=>{cc.moveTo(-8,-8);cc.quadraticCurveTo(-7,-17,0,-17);cc.quadraticCurveTo(7,-17,8,-8);cc.lineTo(8,-5);cc.lineTo(-8,-5)},'#423633',ink,1.5);
 rounded(c,-9,-8,18,4.5,1.8,'#c58c77',ink);ellipse(c,0,-33,3.2,1.9,'#cf8179',ink,.8);c.restore();
 for(let side of [-1,1])if(isRearArm(side))arm(side);c.restore();return a;
}
// A single fixed pinhole camera. z is a station in front of the runner;
// the camera translates by distance on the same road. No object has its own zoom.
const CAMERA_BACK=1100, FOCAL=520, WORLD_LANE=147*CAMERA_BACK/FOCAL;
const WORLD_FAR=13200, NEAR=-950, ROAD_LEFT=-.60, ROAD_RIGHT=2.60;
function elevation(world,view){
 if(view==='flat')return 0;
 // Roughly 2–4° gentle and very long slopes; not a separate scrolling plane.
 return 124*Math.sin(world/2020-.5)+41*Math.sin(world/950+.33);
}
function roadProject(z,l,W,H,horizon,far,distance=0,view='crest',height=0,foundation){
 const depth=CAMERA_BACK+z;
 if(depth<100)return {x:0,y:0,p:0,depth};
 const eye=(H-100-horizon)*CAMERA_BACK/FOCAL+elevation(distance,view);
 const ground=foundation??elevation(distance+z,view),s=FOCAL/depth;
 return {x:W/2+(l-1)*WORLD_LANE*s,y:horizon+(eye-ground-height*CAMERA_BACK/FOCAL)*s,p:CAMERA_BACK/depth,depth};
}
function stations(distance,spacing,near=NEAR,far=WORLD_FAR,offset=0){
 const first=Math.floor((distance+near-offset)/spacing),last=Math.ceil((distance+far-offset)/spacing),items=[];
 for(let id=first;id<=last;id++){
  const z=id*spacing+offset-distance;
  if(z<=far&&z>=near)items.push({id,z});
 }
 return items;
}
function hash(n){n=Math.imul(n^0x45d9f3b,0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);return ((n^(n>>>16))>>>0)/4294967296}
function fog(z){const t=clamp((z-720)/7600,0,1);return 1-t*t*(3-2*t)}
function tint(color,amount){
 const k=parseInt(color.slice(1),16),m=[172,192,178],v=[k>>16&255,k>>8&255,k&255];
 return 'rgb('+v.map((x,i)=>Math.round(m[i]+(x-m[i])*amount)).join(',')+')';
}
function street(c,project,s,W,H,horizon){
 const D=s.distance||0,view=s.viewStyle||'crest',near=NEAR,far=WORLD_FAR;
 const sky=c.createLinearGradient(0,-35,0,horizon+65);
 sky.addColorStop(0,'#4d879f');sky.addColorStop(.45,'#89bac1');sky.addColorStop(.76,'#c5d5bd');sky.addColorStop(1,'#e1ccac');
 c.fillStyle=sky;c.fillRect(-320,-340,W+640,H+680);
 let halo=c.createRadialGradient(W*.73,99,9,W*.73,99,112);halo.addColorStop(0,'#fff5c8c0');halo.addColorStop(1,'#fff5c800');c.fillStyle=halo;c.fillRect(W*.73-116,-17,232,232);
 ellipse(c,W*.73,99,35,35,'#ffe9b3');
 for(let i=0;i<5;i++){let x=22+i*93+Math.sin(i)*4,y=52+hash(i+23)*68;
  path(c,cc=>{cc.moveTo(x-40,y+4);cc.bezierCurveTo(x-30,y-2,x-22,y+1,x-12,y-6);cc.bezierCurveTo(x+4,y-15,x+18,y-4,x+26,y);cc.bezierCurveTo(x+42,y-1,x+48,y+6,x+36,y+8)},'#ecedda7a');
 }
 // The distant wooded ridgeline is sky backdrop, not a row of static city buildings.
 path(c,cc=>{cc.moveTo(-50,horizon+65);cc.lineTo(-50,226);cc.bezierCurveTo(14,202,51,258,106,223);cc.bezierCurveTo(169,196,190,258,236,227);cc.bezierCurveTo(304,204,345,248,W+60,220);cc.lineTo(W+60,horizon+65)},'#aabfb1');
 const floorStart=project(far,1).y;
 c.fillStyle='#acc0b2';c.fillRect(-340,floorStart,W+680,H+400-floorStart);
 // Conservative exact viewport clipping. No visible geometry or art is removed.
 const tr=c.getTransform(),left=(0-tr.e)/tr.a,right=(c.canvas.width-tr.e)/tr.a,top=(0-tr.f)/tr.d,bottom=(c.canvas.height-tr.f)/tr.d;
 function visible(pts,margin=2){let mnX=Infinity,mxX=-Infinity,mnY=Infinity,mxY=-Infinity;for(let p of pts){mnX=Math.min(mnX,p[0]);mxX=Math.max(mxX,p[0]);mnY=Math.min(mnY,p[1]);mxY=Math.max(mxY,p[1]);}return mxX>=left-margin&&mnX<=right+margin&&mxY>=top-margin&&mnY<=bottom+margin;}
 // A ground section has the same height and projection scale across its
 // width. Reuse its center projection instead of recomputing trig per corner.
 const groundCache=new Map();
 const ground=(z,l)=>{let p=groundCache.get(z);if(!p){p=project(z,1);groundCache.set(z,p);}return [p.p?W/2+(l-1)*147*p.p:0,p.y]},quad=(za,zb,la,lb,col)=>{const pts=[ground(za,la),ground(za,lb),ground(zb,lb),ground(zb,la)];if(visible(pts))poly(c,pts,col);};
 const objects=[];
 for(let side of [-1,1]){
  for(let o of stations(D,520,near,8400,side===1?238:0))
   if(o.z>=near)objects.push({kind:'building',...o,side});
  for(let o of stations(D,408,near,5400,side===1?55:148))objects.push({kind:'streetTree',...o,side});
  for(let o of stations(D,594,near,4800,side===1?191:80))objects.push({kind:'lamp',...o,side});
 }
 // Road sections sit at persistent world coordinates; the cross section is
 // identical everywhere. Their shared vertices carry asphalt, curb and verge.
 function roadSection(za,zb,id){
  const n=fog((za+zb)*.5);
  // Complete fog means EVERY road band and stripe has exactly the same
  // RGB as the prepainted background (#acc0b2); avoid 9+ redundant fills.
  // If a crest projects above the paint boundary, preserve its full quad.
  if(n===0){if(Math.min(ground(za,1)[1],ground(zb,1)[1])<floorStart)quad(za,zb,-26,28,'#acc0b2');return;}
  if(Math.min(ground(za,1)[1],ground(zb,1)[1])>bottom+2)return;
  const weave=hash(id*71+2),base=weave>.5?'#5c737c':'#5d747d';
  quad(za,zb, -26,28,tint('#81967b',n));
  quad(za,zb,ROAD_LEFT,ROAD_RIGHT,tint(base,n));
  quad(za,zb,ROAD_LEFT,-.49,tint('#4a666f',n));
  for (const [a,b,col] of [[-.70,-.60,'#bea47a'],[2.60,2.70,'#c1ad8a'],[-.88,-.70,'#c9b69a'],[2.70,2.88,'#c9b69a'],[-1.28,-.88,'#a6a99a'],[2.88,3.28,'#a6a99a']])
   quad(za,zb,a,b,tint(col,n));
  // Thin intermittent lane paint. Each stripe belongs to an absolute segment,
  // and its endpoints are projected through the road's exact ground function.
  if((id%3+3)%3===0){
   const zz=za+(zb-za)*.70;
   for(const l of [.50,1.50])quad(za,zz,l-.011,l+.011,tint('#e6d8b2',n));
  }
  if(n>.4&&id%5===3){
   const a=project(za+(zb-za)*.52,id%2?-.43:2.44),p=a.p;
   ellipse(c,a.x,a.y,6*p,2.1*p,tint('#48616d',n));
  }
 }
 const grid=100,first=Math.floor((D+near)/grid),last=Math.ceil((D+far)/grid);
 for(let id=first;id<last;id++){
  const z=Math.max(near,id*grid-D),end=Math.min(far,(id+1)*grid-D);
  objects.push({kind:'road',z,end,id});
 }
 objects.sort((a,b)=>b.z-a.z||(a.kind==='road'?-1:1));
 const palettes=[
  {wall:'#e6b487',shade:'#bb8565',trim:'#f2d2a0',roof:'#9c5f55',accent:'#a55351'},
  {wall:'#d8c99c',shade:'#b2a17a',trim:'#ede1ad',roof:'#668b7f',accent:'#4d8576'},
  {wall:'#b1c2ab',shade:'#879f90',trim:'#d8dfb8',roof:'#6a8588',accent:'#b57056'},
  {wall:'#d5a08a',shade:'#ae7367',trim:'#f0c3a0',roof:'#9c6663',accent:'#526e81'},
  {wall:'#b5caca',shade:'#84a0a6',trim:'#d8dfca',roof:'#547782',accent:'#a97955'}
 ];
 function building(o){
  const side=o.side,id=o.id,seed=id*173+side*29,kind=Math.floor(hash(seed+12)*5),pal=palettes[kind];
  const z=o.z,depth=250+hash(seed+13)*85,back=z+depth;
  const foundation=Math.min(elevation(D+z,view),elevation(D+z+depth*.5,view),elevation(D+back,view));
  let pr=project(z,1+side*2.04),pb=project(back,1+side*2.04);
  if(pr.p===0||!fog(z)||(side<0&&pb.x<-90)||(side>0&&pb.x>W+90))return;
  const h=134+hash(seed+8)*80+(kind===4?30:0), width=.78+hash(seed+3)*.44,l=1+side*2.04,lout=l+side*width;
  c.save();c.globalAlpha=fog(z)*.98;
  // Each face is a true projection of a world rectangle; all edges share a vanishing point.
  // Same exact pinhole projection as roadProject, with frame eye and
  // rigid building foundation reused; avoids thousands of redundant trig calls.
  const eye=(H-100-horizon)*CAMERA_BACK/FOCAL+elevation(D,view);
  function pt(z,l,height){const depth=CAMERA_BACK+z;if(depth<100)return [0,0];const q=FOCAL/depth;return [W/2+(l-1)*WORLD_LANE*q,horizon+(eye-foundation-height*CAMERA_BACK/FOCAL)*q];}
  function sidePt(u,v){return pt(z+(back-z)*u,l,v)}
  function frontPt(u,v){return pt(z,l+(lout-l)*u,v)}
  function rect(fn,u0,u1,v0,v1,col,stroke=null){const pts=[fn(u0,v0),fn(u1,v0),fn(u1,v1),fn(u0,v1)];const lw=Math.max(.45,1.25*pr.p);if(visible(pts,lw+2))poly(c,pts,col,stroke,lw);}
  // Broad directional cast shadow on the road exists only where the building exists.
  if(side===1&&pr.p>.06){poly(c,[ground(z,2.65),ground(back,2.65),ground(Math.min(far,back+55),1.95),ground(z+55,1.95)],'rgba(45,65,76,.11)')}
  const f0=pt(z,l,0),f1=pt(z,lout,0),f2=pt(z,lout,h),f3=pt(z,l,h),b0=pt(back,l,0),b3=pt(back,l,h),b2=pt(back,lout,h);
  let frontCol=side===-1?pal.wall:pal.shade,wallCol=side===-1?pal.shade:pal.wall;
  let wallGradient=c.createLinearGradient(f3[0],f3[1],f0[0],f0[1]);wallGradient.addColorStop(0,frontCol);wallGradient.addColorStop(1,pal.shade);
  poly(c,[f0,f1,f2,f3],wallGradient,ink,Math.max(.45,1.7*pr.p));
  poly(c,[f0,b0,b3,f3],wallCol,ink,Math.max(.45,1.6*pr.p));
  const roofH=(kind===1||kind===3)?26+hash(seed+9)*18:4+hash(seed+10)*7;
  if(roofH>18){let ridge=l+(lout-l)*.57;
   let r0=pt(z,ridge,h+roofH),r1=pt(back,ridge,h+roofH);
   poly(c,[f3,f2,r0],pal.trim,ink,Math.max(.4,1.3*pr.p));
   poly(c,[f3,b3,r1,r0],pal.roof,ink,Math.max(.4,1.4*pr.p));poly(c,[r0,r1,b2,f2],pal.shade,ink,Math.max(.4,1.4*pr.p));
   if(pr.p>.1)for(let k=1;k<6;k++){let zz=z+(back-z)*k/6;line(c,[pt(zz,l,h),pt(zz,ridge,h+roofH)],pal.trim,Math.max(.35,.7*pr.p))}
  }else{
   poly(c,[pt(z,l-.02*side,h+roofH),pt(z,lout+.04*side,h+roofH),pt(back,lout+.04*side,h+roofH),pt(back,l-.02*side,h+roofH)],pal.roof,ink,Math.max(.45,1.4*pr.p));
   if(pr.p>.1)for(let k=1;k<5;k++)line(c,[pt(z,l+(lout-l)*k/5,h+roofH),pt(back,l+(lout-l)*k/5,h+roofH)],pal.shade,Math.max(.35,.6*pr.p));
  }
  // Stable cornice and porch plinth.
  rect(sidePt,0,1,h-8,h-3,pal.trim);rect(frontPt,0,1,h-8,h-3,pal.trim);
  rect(sidePt,0,1,0,5,pal.shade);rect(frontPt,0,1,0,5,pal.shade);
  // Distinct windows: shutters, lintels, glass reflections, pots and balcony silhouettes.
  const floors=Math.max(2,Math.floor((h-55)/38)),bays=kind===4?4:3;
  for(let floor=0;floor<floors;floor++){let y=58+floor*38;if(y+26>h-9)break; rect(sidePt,.015,.985,y-5,y-2,pal.trim);
   for(let k=0;k<bays;k++){
    const u=.10+k*(.80/bays),w=.60/bays,lit=hash(seed+floor*67+k*29)>.7;
    rect(sidePt,u,u+w,y,y+24,'#425b65',ink);
    rect(sidePt,u+.012,u+w-.012,y+2,y+22,lit?'#d9c799':'#71979e');
    rect(sidePt,u+w*.45,u+w*.55,y+2,y+22,pal.trim);
    if(pr.p>.06){
     rect(sidePt,u-.012,u+w+.012,y-3,y,pal.trim,ink);
     if(kind===1||kind===2){rect(sidePt,u-.036,u-.012,y,y+24,pal.accent);rect(sidePt,u+w+.012,u+w+.036,y,y+24,pal.accent);}
     else if(kind===4){line(c,[sidePt(u+.022,y+19),sidePt(u+w*.45,y+5)],'#bdd5c7',Math.max(.4,.65*pr.p))}
     if(hash(seed+k*13+floor*19)>.73&&pr.p>.09){rect(sidePt,u-.015,u+w+.015,y-7,y-1,'#b27a57',ink);for(let j=0;j<3;j++){let leaf=sidePt(u+w*(j+.5)/3,y+1);ellipse(c,leaf[0],leaf[1],3.1*pr.p,4.4*pr.p,'#69976e');if(j===1)ellipse(c,leaf[0],leaf[1]-3*pr.p,1.9*pr.p,1.9*pr.p,'#e9b66d')}}
    }
   }
   for(let k=0;k<2;k++){let u=.12+k*.44;rect(frontPt,u,u+.26,y,y+24,'#4a6770',ink);rect(frontPt,u+.026,u+.234,y+3,y+21,'#92b2b1');rect(frontPt,u+.115,u+.142,y+2,y+22,pal.trim);rect(frontPt,u-.025,u+.285,y-3,y,pal.trim)}
  }
  // Ground-floor shop, with a different storefront motif on every block.
  rect(sidePt,.04,.96,5,47,'#456069',ink);rect(sidePt,.08,.41,9,34,'#9fbdaf');rect(sidePt,.56,.92,9,34,'#a7c4af');
  rect(sidePt,.42,.55,5,37,'#344c55',ink);rect(sidePt,.45,.52,9,26,'#7ca1a1');
  rect(sidePt,.04,.96,39,48,pal.accent,ink);
  rect(frontPt,.08,.92,5,36,'#46616a',ink);rect(frontPt,.12,.88,8,33,'#a3beb0');rect(frontPt,.05,.95,35,46,pal.accent,ink);
  if(pr.p>.055){
   for(let k=0;k<4;k++){let u=.12+k*.17;rect(sidePt,u,u+.08,11,18,['#c98d63','#edc58b','#b0bfa6','#ddc3a0'][k]);}
   // Rounded shop plaques and projecting painted awning, all their anchors lie in the side plane.
   let sign=sidePt(.49,54);rounded(c,sign[0]-13*pr.p,sign[1]-4.5*pr.p,26*pr.p,9*pr.p,2.2*pr.p,pal.trim,ink);
   line(c,[[sign[0]-7*pr.p,sign[1]],[sign[0]+7*pr.p,sign[1]]],pal.accent,Math.max(.55,1.5*pr.p));
   if(kind!==4){let z0=z+(back-z)*.05,z1=z+(back-z)*.95;let aw0=pt(z0,l,48),aw1=pt(z1,l,48),aw2=pt(z1,l-side*.15,39),aw3=pt(z0,l-side*.15,39);
    poly(c,[aw0,aw1,aw2,aw3],pal.accent,ink,Math.max(.45,1.2*pr.p));
    if(kind!==2&&pr.p>.085)for(let j=0;j<5;j++){let a=z0+(z1-z0)*j/5,b=a+(z1-z0)/10;poly(c,[pt(a,l,48),pt(b,l,48),pt(b,l-side*.15,39),pt(a,l-side*.15,39)],pal.trim);}
   }
  }
  c.restore();
 }
 function streetTree(o){
  let seed=o.id*117+o.side*17;if(hash(seed+55)<.35)return;
  let z=o.z,t=project(z,1+o.side*1.88),p=t.p;if(!p||t.x<-105||t.x>W+105)return;c.save();c.globalAlpha=.85*fog(z);
  const tall=42+hash(seed+7)*21,col=['#719c6f','#72986e','#91ad72','#6c996f'][Math.floor(hash(seed+8)*4)];
  ellipse(c,t.x+o.side*8*p,t.y+2*p,18*p,4.7*p,'#617e7044');
  poly(c,[[t.x-9*p,t.y-11*p],[t.x+9*p,t.y-11*p],[t.x+6*p,t.y],[t.x-6*p,t.y]],'#bb825e',ink,Math.max(.4,p));
  line(c,[[t.x,t.y-9*p],[t.x-2*p,t.y-tall*p]],'#765b43',Math.max(.45,4.3*p));
  for(let j=0;j<7;j++){let xx=t.x+(j-3)*7.8*p,yy=t.y-(tall+8+Math.sin(j*.52)*11)*p;ellipse(c,xx,yy,(14+hash(seed+j)*5)*p,(14+hash(seed+j+11)*6)*p,col,'#557d62',Math.max(.35,.52*p));ellipse(c,xx-3*p,yy-5*p,6*p,4.1*p,'#add080');}
  if(hash(seed+9)>.6){for(let j=0;j<3;j++)ellipse(c,t.x+(j-1)*7*p,t.y-13*p,2.6*p,3.1*p,j===1?'#f0ce83':'#e89c7c')}
  c.restore();
 }
 function lamp(o){
  let t=project(o.z,1+o.side*1.73),p=t.p;if(!p||t.x<-105||t.x>W+105)return;c.save();c.globalAlpha=.82*fog(o.z);
  line(c,[[t.x,t.y],[t.x,t.y-75*p],[t.x-o.side*15*p,t.y-84*p]],'#355464',Math.max(.6,3.4*p));
  ellipse(c,t.x-o.side*15*p,t.y-84*p,9*p,4.2*p,'#f7dc95',ink,Math.max(.45,.9*p));c.restore();
 }
 for(const o of objects){if(o.kind==='road')roadSection(o.z,o.end,o.id);else if(o.kind==='building')building(o);else if(o.kind==='streetTree')streetTree(o);else lamp(o)}
}
// Original neighborhood patrol bot: round brass shell, bright blue lens, two soft rotor discs.
function drone(c,x,y,clock,intensity){
 const q=.64+.24*intensity,bob=3*Math.sin(clock*7);c.save();
 ellipse(c,x,y+5,26*q,7*q,'rgba(29,46,56,.25)');
 c.translate(x,y-39*q+bob);c.scale(q,q);
 // brushed orange shell and two ducted rotors, readable silhouette against road.
 line(c,[[-19,-7],[-36,-9]],'#445e68',7);line(c,[[19,-7],[36,-9]],'#445e68',7);
 for(let side of [-1,1]){ellipse(c,side*36,-10,16,8,'#263f4a',ink,2);ellipse(c,side*36,-10,12.5,4.7,'#b9d3c6');c.save();c.translate(side*36,-10);c.rotate(Math.sin(clock*37)*.74);line(c,[[-12,0],[12,0]],'#f8eac3',2.2);c.restore();}
 path(c,cc=>{cc.moveTo(-25,-9);cc.quadraticCurveTo(-18,-28,0,-26);cc.quadraticCurveTo(19,-28,25,-9);cc.quadraticCurveTo(28,9,17,17);cc.quadraticCurveTo(0,24,-17,17);cc.quadraticCurveTo(-28,9,-25,-9)},'#e6ab51',ink,2.5);
 path(c,cc=>{cc.moveTo(-25,3);cc.quadraticCurveTo(0,15,25,3);cc.quadraticCurveTo(23,17,13,19);cc.quadraticCurveTo(-9,24,-20,14)},'#a7673f');
 rounded(c,-17,-11,34,22,7,'#283f50',ink);ellipse(c,0,0,10,8,'#4cc6c3',ink,1.5);ellipse(c,-1,-1,5,5,'#ccf1d7');ellipse(c,1,-2,2,2,'#f3fff3');
 line(c,[[-12,-14],[-3,-13]],'#fff0ba',2);line(c,[[5,-13],[13,-14]],'#fff0ba',2);
 line(c,[[0,-26],[0,-33]],ink,2.4);ellipse(c,0,-35,4.5,3.6,Math.sin(clock*12)>0?'#ee7251':'#ffd77a',ink,1);
 poly(c,[[-10,20],[10,20],[6,25],[-6,25]],'#506d72',ink,1.2);c.restore();
}
root.RunnerArt={pose,runner,street,drone,shoeFrame,roadProject,stations};
})(window);






