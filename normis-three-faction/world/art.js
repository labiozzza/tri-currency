// Replaced with reviewed atlas references on receipt. False means transparent
// prototype geometry remains; do not label it as generated artwork.
export const ART={world:{file:'assets/world-atlas.webp',width:1024,height:1024,cols:4,rows:4},city:{file:'assets/city-atlas.webp',width:1536,height:1536,cols:3,rows:3},cityBackground:'assets/city-panorama.webp',townHall:'assets/town-hall.webp'};
export const worldSlots={haven:0,west:2,east:1,wood:5,mine:3,stone:4,ford:8,march:6,camp:7,grove:5};
export const citySlots={tavern:0,market:1,training:5,repair:3,recruit:2,artifact:4};
export const artFiles=()=>[ART.world?.file,ART.city?.file,ART.cityBackground,ART.townHall].filter(Boolean);
export function svgSprite(slot,x,y,w,h){
 const a=ART.world;if(!a||slot===undefined)return '';
 const cw=a.width/a.cols,ch=a.height/a.rows,col=slot%a.cols,row=Math.floor(slot/a.cols);
 return '<svg x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" viewBox="'+(col*cw)+' '+(row*ch)+' '+cw+' '+ch+'" overflow="hidden" pointer-events="none"><image href="'+a.file+'" width="'+a.width+'" height="'+a.height+'"/></svg>';
}
export function citySprite(slot){const a=ART.city;if(!a||slot===undefined)return '';return '<span class="city-sprite" style="background-image:url('+a.file+');background-size:'+(100*a.cols)+'% '+(100*a.rows)+'%;background-position:'+100*(slot%a.cols)/Math.max(1,a.cols-1)+'% '+100*Math.floor(slot/a.cols)/Math.max(1,a.rows-1)+'%"></span>'}

// Exact reviewed normalized anchors and alpha bounding boxes from the original
// city panorama manifest and existing modular atlas. Anchor is 256,460 in 512².
export const cityPanorama={width:1586,height:992,anchors:{
 store:{slot:6,x:.10,y:.34,w:.115,z:1,bbox:[30,48,482,460]},
 gate:{slot:7,x:.90,y:.34,w:.12,z:1,bbox:[30,41,482,460]},
 townhall:{x:.32,y:.35,w:.17,z:2,bbox:[22,74,490,460]},
 guild:{x:.68,y:.35,w:.18,z:3,bbox:[80,20,468,472]},
 artifact:{slot:4,x:.50,y:.42,w:.235,z:2,bbox:[41,32,471,460]},
 training:{slot:5,x:.81,y:.54,w:.208,z:4,bbox:[30,130,482,460]},
 well:{slot:8,x:.51,y:.53,w:.074,z:3,bbox:[73,32,439,460]},
 tavern:{slot:0,x:.20,y:.55,w:.22,z:4,bbox:[38,32,473,460]},
 market:{slot:1,x:.20,y:.87,w:.245,z:7,bbox:[30,107,482,460]},
 repair:{slot:3,x:.52,y:.88,w:.245,z:8,bbox:[41,32,471,460]},
 recruit:{slot:2,x:.79,y:.83,w:.244,z:6,bbox:[30,33,481,460]}
}};
