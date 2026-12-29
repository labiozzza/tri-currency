export const WORLD_W=1280,WORLD_H=800,CELL=32;
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function cameraBox(camera,width,height,mobile=false){
 const ppc=clamp(camera.ppc??(mobile?45:52),36,76),scale=ppc/CELL;
 const w=Math.min(WORLD_W,Math.max(CELL,width/scale)),h=Math.min(WORLD_H,Math.max(CELL,height/scale));
 return {x:clamp(camera.x-w/2,0,WORLD_W-w),y:clamp(camera.y-h/2,0,WORLD_H-h),w,h,ppc};
}
export const boxString=b=>[b.x,b.y,b.w,b.h].map(x=>Math.round(x*1000)/1000).join(' ');
export function normalizedCamera(box,ppc){return {x:box.x+box.w/2,y:box.y+box.h/2,ppc:ppc??box.ppc}}
export function screenPan(camera,dx,dy,width,height,mobile=false){let b=cameraBox(camera,width,height,mobile);return normalizedCamera(cameraBox({x:b.x+b.w/2-dx*b.w/width,y:b.y+b.h/2-dy*b.h/height,ppc:b.ppc},width,height,mobile),b.ppc);}
export function zoomCamera(camera,by,width,height,mobile=false){const b=cameraBox(camera,width,height,mobile);return normalizedCamera(cameraBox({x:b.x+b.w/2,y:b.y+b.h/2,ppc:clamp(b.ppc+by,36,76)},width,height,mobile));}
