(function(root){
'use strict';
const tex=new Image();tex.src='assets/obstacle-textures.webp'; // original ImageGen-derived 3x3 face atlas
const faceRow={truck:0,van:1,barrier:2};
const loaded=()=>tex.complete&&tex.naturalWidth>0;
function polygon(c,p,fill,stroke,width=1){c.beginPath();p.forEach((v,i)=>i?c.lineTo(v.x,v.y):c.moveTo(v.x,v.y));c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}}
function triangle(c,s,t){
 const [a,b,d]=s,[e,f,g]=t,den=(b.x-a.x)*(d.y-a.y)-(d.x-a.x)*(b.y-a.y);
 if(Math.abs(den)<.001)return;
 const u=((f.x-e.x)*(d.y-a.y)-(g.x-e.x)*(b.y-a.y))/den,v=((g.x-e.x)*(b.x-a.x)-(f.x-e.x)*(d.x-a.x))/den;
 const w=((f.y-e.y)*(d.y-a.y)-(g.y-e.y)*(b.y-a.y))/den,k=((g.y-e.y)*(b.x-a.x)-(f.y-e.y)*(d.x-a.x))/den;
 c.save();polygon(c,t);c.clip();c.transform(u,w,v,k,e.x-u*a.x-v*a.y,e.y-w*a.x-k*a.y);c.drawImage(tex,0,0);c.restore();
}
function textured(c,p,row,col,fallback,shade){
 polygon(c,p,fallback);
 if(loaded()&&row!==undefined){
 const n=tex.naturalWidth/3,m=tex.naturalHeight/3,sx=col*n+1,sy=row*m+1,sw=n-2,sh=m-2;
 const source=(u,v)=>({x:sx+sw*u,y:sy+sh*v});
 const dest=(u,v)=>{let weights=[(1-u)*(1-v),u*(1-v),u*v,(1-u)*v],sum=0,x=0,y=0;
 for(let i=0;i<4;i++){let q=weights[i]*p[i].depth;sum+=q;x+=q*p[i].x;y+=q*p[i].y;}return {x:x/sum,y:y/sum};};
 const N=3;for(let i=0;i<N;i++)for(let j=0;j<N;j++){
 let a=i/N,b=j/N,d=(i+1)/N,e=(j+1)/N,s=[source(a,b),source(d,b),source(d,e),source(a,e)],t=[dest(a,b),dest(d,b),dest(d,e),dest(a,e)];
 triangle(c,[s[0],s[1],s[2]],[t[0],t[1],t[2]]);triangle(c,[s[0],s[2],s[3]],[t[0],t[2],t[3]]);
 }
 }
 if(shade)polygon(c,p,shade);polygon(c,p,null,'#344e52',.8);
}
function draw(c,r,P){
 const b=RunnerPhysics.shape(r);if(!b)return;
 const z=r.z,back=z+b.len,x=r.lane-b.w,xx=r.lane+b.w,y=r.height||0,h=b.h;
 const p=(a,l,v)=>P(a,l,v);
 if(r.type==='ramp'){
 let rearL=p(z,x,0),rearR=p(z,xx,0),frontL=p(back,x,h),frontR=p(back,xx,h);
 polygon(c,[rearL,frontL,p(back,x,0)],'#a86a46','#344e52');
 polygon(c,[rearR,frontR,p(back,xx,0)],'#98603e','#344e52');
 textured(c,[frontL,frontR,rearR,rearL],2,2,'#d7ad71','rgba(85,65,41,.12)');
 for(let i=1;i<5;i++){let k=i/5,zz=z+b.len*k,hh=h*k;polygon(c,[p(zz,x+.04,hh+.3),p(zz,xx-.04,hh+.3),p(zz+12,xx-.04,hh+3.8),p(zz+12,x+.04,hh+3.8)],'#f5d69c99')}
 let q=z+b.len*.47;
 polygon(c,[p(q,x+.12,h*.47+1),p(q+38,r.lane,h*.575+1),p(q,xx-.12,h*.47+1),p(q+18,r.lane,h*.52+1)],'#fff3bd');return;
 }
 if(r.type==='arch'){for(let solid of RunnerPhysics.solids(r))box(c,solid,P,'barrier');return;}
 box(c,{x:r.lane,w:b.w,z,len:b.len,y,h},P,r.type);
}
function box(c,b,P,type){
 let l=b.x-b.w,r=b.x+b.w,z=b.z,zz=b.z+b.len,y=b.y,h=b.h;
 const p=(a,x,v)=>P(a,x,v);
 const a=p(z,l,y),d=p(z,r,y),e=p(zz,l,y),f=p(zz,r,y),A=p(z,l,y+h),D=p(z,r,y+h),E=p(zz,l,y+h),F=p(zz,r,y+h);
 if(![a,d,e,f,A,D,E,F].every(v=>v.depth>100))return;
 const row=faceRow[type]??2;
 polygon(c,[p(z-15,l-.025,y),p(z-15,r+.025,y),p(zz+10,r+.025,y),p(zz+10,l-.025,y)],'rgba(29,48,53,.22)');
 if(b.x>1.015)textured(c,[A,E,e,a],row,1,type==='barrier'?'#d18b50':'#a87955','rgba(23,47,51,.13)');
 else if(b.x<.985)textured(c,[D,F,f,d],row,1,type==='barrier'?'#d18b50':'#a87955','rgba(23,47,51,.13)');
 textured(c,[E,F,D,A],row,2,'#d8c6a9','rgba(255,244,208,.08)');

 textured(c,[A,D,d,a],row,0,type==='truck'?'#d89a64':'#639b99',null);

}
root.RunnerObstacles={draw,loaded};
})(globalThis);
