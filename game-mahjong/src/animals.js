import {HERO_NAMES,HERO_PORTRAITS} from './heroes.js';
import {FRIEND_NAMES,FRIEND_PORTRAITS} from './friends.js';
import {ORIGINAL_COUNT} from './catalog.js';
// Original vector animal portraits, drawn on a 64 × 64 canvas.
const ORIGINAL_NAMES=['Котёнок','Щенок','Поросёнок','Божья коровка','Медвежонок','Зайчонок',
  'Лисёнок','Лягушонок','Цыплёнок','Панда','Коала','Совёнок'];
export const NAMES=[...ORIGINAL_NAMES,...HERO_NAMES,...FRIEND_NAMES];
const stroke='stroke="#44354a" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"';
const path=(d,c)=>`<path d="${d}" fill="${c}" ${stroke}/>`;
const ellipse=(x,y,rx,ry,c)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" ${stroke}/>`;
const line=d=>`<path d="${d}" fill="none" ${stroke}/>`;
const dot=(x,y,r=2.7)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#382d40"/><circle cx="${x-0.8}" cy="${y-1}" r=".85" fill="#fff"/>`;
const cheeks=(c='#f58f90')=>`<ellipse cx="16" cy="39" rx="4" ry="2.7" fill="${c}"/><ellipse cx="48" cy="39" rx="4" ry="2.7" fill="${c}"/>`;
const eyes=(y=33)=>dot(23,y)+dot(41,y);
const mouth=line('M27 42 Q32 48 37 42');
const face=c=>ellipse(32,34,23,20,c);
const roundEars=c=>ellipse(15,17,9,9,c)+ellipse(49,17,9,9,c);
const portraits=[
 path('M10 28 L10 8 Q11 5 15 9 L27 20 L38 20 L50 9 Q54 5 54 10 L54 29Z','#efa958')+
 path('M14 15 L15 25 L23 21Z','#f28f88')+path('M50 15 L41 21 L50 25Z','#f28f88')+
 face('#f6b85e')+path('M25 16 L28 23 L32 17 L36 23 L39 16','#d88641')+
 eyes()+cheeks()+path('M28 38 L36 38 L32 41Z','#d97778')+line('M32 41 Q28 46 25 42 M32 41 Q36 46 39 42 M12 36 L20 38 M11 41 L19 41 M52 36 L44 38 M53 41 L45 41'),
 path('M18 18 Q7 11 5 26 Q3 41 13 42 Q20 39 23 25Z','#956044')+
 path('M46 18 Q57 11 59 26 Q61 41 51 42 Q44 39 41 25Z','#956044')+
 face('#e9b780')+path('M13 28 Q17 13 31 15 Q27 22 21 25Z','#a86c4c')+
 ellipse(32,42,12,8,'#f8d8ae')+eyes(32)+path('M27 38 Q32 35 37 38 Q35 43 32 43 Q29 43 27 38Z','#523747')+line('M32 43 Q30 47 27 45 M32 43 Q34 47 37 45'),
 ellipse(15,17,8,9,'#f197a0')+ellipse(49,17,8,9,'#f197a0')+
 face('#f7aeb3')+eyes(30)+ellipse(32,42,12,8,'#f08091')+dot(27,42,1.7)+dot(37,42,1.7)+cheeks('#ec7f88'),
 line('M25 15 L20 7 M39 15 L44 7')+dot(19,7,3)+dot(45,7,3)+ellipse(32,34,23,23,'#ed6555')+
 path('M13 23 Q17 9 32 10 Q47 9 51 23 Q32 30 13 23Z','#493747')+
 line('M32 26 L32 56')+ellipse(19,35,3,3,'#493747')+ellipse(24,47,3,3,'#493747')+ellipse(45,35,3,3,'#493747')+ellipse(40,47,3,3,'#493747')+dot(27,19,2)+dot(37,19,2),
 roundEars('#a56b4a')+ellipse(15,17,4,4,'#e6a77b')+ellipse(49,17,4,4,'#e6a77b')+
 face('#c88a5c')+ellipse(32,41,12,9,'#f2c690')+eyes(30)+path('M27 37 Q32 34 37 37 Q35 42 32 42 Q29 42 27 37Z','#61404a')+line('M32 42 L32 45 M27 46 Q32 49 37 46'),
 path('M18 24 Q9 5 17 3 Q24 1 28 22Z','#f0c4ae')+path('M36 22 Q40 1 47 3 Q55 5 46 24Z','#f0c4ae')+
 path('M19 17 Q15 7 19 7 Q23 7 25 18Z','#ee8d9b')+path('M39 18 Q41 7 45 7 Q49 7 45 17Z','#ee8d9b')+
 face('#f5d6be')+eyes(32)+cheeks()+path('M28 38 L36 38 L32 42Z','#db7e89')+mouth,
 path('M9 29 L9 7 Q10 4 15 9 L27 20 L39 20 L51 8 Q55 4 55 10 L54 30Z','#e9803b')+
 path('M13 14 L15 24 L22 20Z','#624050')+path('M51 14 L42 20 L49 24Z','#624050')+
 face('#f29443')+path('M10 33 Q20 35 32 46 Q44 35 54 33 Q53 53 32 55 Q11 53 10 33Z','#ffe0ac')+
 eyes(30)+path('M27 40 Q32 37 37 40 L32 45Z','#503547'),
 ellipse(18,18,9,9,'#85bd65')+ellipse(46,18,9,9,'#85bd65')+
 face('#98cb72')+dot(18,18,3.5)+dot(46,18,3.5)+cheeks('#e8a37e')+line('M20 38 Q32 49 44 38'),
 path('M27 15 Q21 8 27 7 Q31 7 32 13 Q36 5 41 9 Q44 13 37 17Z','#f8bb46')+
 face('#ffcf58')+eyes(31)+cheeks('#f2a16d')+path('M25 38 L32 35 L39 38 L32 43Z','#ed8c39'),
 roundEars('#54485b')+face('#f3e9d8')+ellipse(21,32,8,9,'#625368')+ellipse(43,32,8,9,'#625368')+
 dot(22,31)+dot(42,31)+path('M27 40 Q32 36 37 40 L32 44Z','#54485b')+line('M27 46 Q32 49 37 46'),
 ellipse(11,19,10,11,'#91a6b4')+ellipse(53,19,10,11,'#91a6b4')+
 ellipse(11,19,5,6,'#e5a6a6')+ellipse(53,19,5,6,'#e5a6a6')+face('#a9bbc4')+eyes(31)+ellipse(32,37,6,8,'#596479')+line('M26 48 Q32 51 38 48'),
 path('M10 25 L10 8 L24 17 Q32 13 40 17 L54 8 L54 25Z','#a57769')+
 face('#bf9276')+ellipse(22,32,10,11,'#f5d4a0')+ellipse(42,32,10,11,'#f5d4a0')+
 dot(22,32,3.5)+dot(42,32,3.5)+path('M28 38 L36 38 L32 44Z','#e5963f')+line('M23 49 L26 46 L29 49 M35 49 L38 46 L41 49')
];
if(portraits.length!==ORIGINAL_COUNT)throw new Error('Original portrait IDs changed');
export function animalSprite() {
  return `<svg xmlns="http://www.w3.org/2000/svg" class="sprite-defs" aria-hidden="true">${[...portraits,...HERO_PORTRAITS,...FRIEND_PORTRAITS].map((p,i)=>
    `<symbol id="animal-${i}" viewBox="0 0 64 64">${p}</symbol>`).join('')}</svg>`;
}
export function animalIcon(face) {
  return `<svg class="animal" viewBox="0 0 64 64" aria-hidden="true"><use href="#animal-${face}"></use></svg>`;
}
