/* Renderer contract for future genuine organic environment art; existing
   provisional terrain remains explicitly identified until assets arrive. */
import {COLS,ROWS,CELL,TERRAIN} from './terrain.js';
import {BRIDGE_LAYOUT} from './bridge-layout.js';
export const MAP_ART={
 fallback:'assets/overworld-painted.webp',cleanBase:'assets/overworld-base.webp',
 overlay:{file:'assets/terrain-overlay-atlas.webp',width:1536,height:1536,cols:4,rows:4,anchor:[192,336]}, // {file,width:1536,height:1536,cols:4,rows:4,anchor:[192,336]}
 ground:{file:'assets/ground-atlas.webp',width:1536,height:1536,cols:4,rows:4,tileSize:64,slots:{grass:0,grassAlt:1,bank:2,shallow:3,water:4,roadEdge:5,road:6,bridge:7}},
 composite:'assets/overworld-authored.webp', // exact high-resolution atlas/mask composite
 masks:Object.fromEntries(['grass-alt','bank','shallow','water','road-edge','road','bridge'].map(k=>[k,'assets/terrain-mask-'+k+'.png']))
};
const hash=(x,y)=>((Math.imul(x+113,19349663)^Math.imul(y+317,83492791))>>>0);
const terrain=(x,y)=>x>=0&&y>=0&&x<COLS&&y<ROWS?TERRAIN[y][x]:'x';
const xy=(x,y)=>({x:(x+.5)*CELL,y:(y+.5)*CELL});
function sprite(a,slot,x,y,w,h,anchor=null){
 const cw=a.width/a.cols,ch=a.height/a.rows,col=slot%a.cols,row=Math.floor(slot/a.cols),ax=anchor?anchor[0]/cw:.5,ay=anchor?anchor[1]/ch:.5;
 return '<svg x="'+(x-w*ax)+'" y="'+(y-h*ay)+'" width="'+w+'" height="'+h+'" viewBox="'+col*cw+' '+row*ch+' '+cw+' '+ch+'" overflow="hidden" pointer-events="none"><image href="'+a.file+'" width="'+a.width+'" height="'+a.height+'"/></svg>';
}
export function terrainPlacements(){
 let out=[];
 for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){
  const t=terrain(x,y),n=[[1,0],[-1,0],[0,1],[0,-1]].filter(([dx,dy])=>terrain(x+dx,y+dy)===t).length,h=hash(x,y),p=xy(x,y);
  if(t==='f'){
   const slot=n>=3?(h%2):n===2?[0,1,2,3][h%4]:[2,3,14,15][h%4];
   const size=n>=3?64+h%14:n===2?56+h%12:44+h%11;out.push({slot,x:p.x+(h%7-3),y:p.y+(h%7-3),size,kind:'forest',cell:{x,y}});
  }else if(t==='m'){
   const slot=n>=3?4+h%3:[5,6,7,11][h%4],size=(n>=3?66:49)+h%12;out.push({slot,x:p.x+(h%5-2),y:p.y+(h%7-3),size,kind:'rock',cell:{x,y}});
  }else if(t==='g'){
   const bank=[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>terrain(x+dx,y+dy)==='w');
   if(bank&&h%4===0)out.push({slot:10,x:p.x+(h%5-2),y:p.y,size:19+h%10,kind:'decoration',cell:{x,y}});
   else if(h%13===0){const slot=h%31===0?8:[9,12][h%2];out.push({slot,x:p.x,y:p.y,size:14+h%12,kind:'decoration',cell:{x,y}});}

  }
 }
 return out.sort((a,b)=>a.y-b.y||a.x-b.x);
}
export function mapTerrainSVG(art=MAP_ART){
 if(art.composite)return '<image href="'+art.composite+'" width="1280" height="800" preserveAspectRatio="none" pointer-events="none"/>';
 if(!art.overlay&&!art.ground)return '<image href="'+art.fallback+'" width="1280" height="800" preserveAspectRatio="none" pointer-events="none"/>';
 let base='';
 if(art.ground&&art.masks){
  const a=art.ground,tile=a.tileSize||64,slots=a.slots;
  const role=[['grass',null],['grassAlt','grass-alt'],['bank','bank'],['shallow','shallow'],['water','water'],['roadEdge','road-edge'],['road','road']];
  let defs='',layers='';for(const [k,mask] of role){if(!Number.isInteger(slots[k]))continue;const pid='terrain-pattern-'+k,mid='terrain-mask-'+k;defs+='<pattern id="'+pid+'" width="'+tile+'" height="'+tile+'" patternUnits="userSpaceOnUse">'+sprite(a,slots[k],tile/2,tile/2,tile,tile)+'</pattern>';
   if(mask){defs+='<mask id="'+mid+'" maskUnits="userSpaceOnUse" x="0" y="0" width="1280" height="800" style="mask-type:luminance"><image href="'+art.masks[mask]+'" width="1280" height="800" preserveAspectRatio="none"/></mask>';}
   layers+='<rect width="1280" height="800" fill="url(#'+pid+')" '+(mask?'mask="url(#'+mid+')"':'')+'/>';
  }
  if(Number.isInteger(slots.bridge)){
   BRIDGE_LAYOUT.forEach((b,i)=>{const pid='terrain-bridge-pattern-'+i,mid='terrain-bridge-mask-'+i,bt=38;
    defs+='<pattern id="'+pid+'" width="'+bt+'" height="'+bt+'" patternUnits="userSpaceOnUse" patternTransform="rotate('+b.angle+')">'+sprite(a,slots.bridge,bt/2,bt/2,bt,bt)+'</pattern><mask id="'+mid+'" maskUnits="userSpaceOnUse" x="0" y="0" width="1280" height="800" style="mask-type:luminance"><image href="'+b.mask+'" width="1280" height="800" preserveAspectRatio="none"/></mask>';
    layers+='<rect width="1280" height="800" fill="url(#'+pid+')" mask="url(#'+mid+')"/>';
   });
  }base='<defs>'+defs+'</defs><g pointer-events="none">'+layers+'</g>';
 }else base='<image href="'+(art.overlay?art.cleanBase:art.fallback)+'" width="1280" height="800" preserveAspectRatio="none" pointer-events="none"/>';
 if(art.overlay)base+=terrainPlacements().map(p=>sprite(art.overlay,p.slot,p.x,p.y,p.size,p.size,art.overlay.anchor||[192,336])).join('');
 return base;
}
