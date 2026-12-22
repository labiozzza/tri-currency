// Original vector characters. IDs 12–25 extend the original animal set.
export const HERO_NAMES=[
  'Мира в шлеме','Кот в плаще','Щенок-спасатель','Пёс-пилот',
  'Поросёнок-исследователь','Медвежонок-лётчик','Зайка-садовник','Единорог',
  'Робот-помощник','Выдра-морячок','Лис-звездочёт','Ёж-пекарь','Енот-изобретатель','Сова-проводник'
];
const ink='#44354a';
const st=`stroke="${ink}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"`;
const p=(d,c)=>`<path d="${d}" fill="${c}" ${st}/>`;
const l=d=>`<path d="${d}" fill="none" ${st}/>`;
const e=(x,y,rx,ry,c)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" ${st}/>`;
const r=(x,y,w,h,rad,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rad}" fill="${c}" ${st}/>`;
const d=(x,y,rad,c=ink)=>`<circle cx="${x}" cy="${y}" r="${rad}" fill="${c}"/>`;
const eye=(x,y)=>d(x,y,2.4)+d(x-.7,y-.9,.8,'#fff');
const eyes=(y=32)=>eye(23,y)+eye(41,y);
const blush=(c='#ee9392')=>`<ellipse cx="16" cy="38" rx="3.5" ry="2.3" fill="${c}"/><ellipse cx="48" cy="38" rx="3.5" ry="2.3" fill="${c}"/>`;
const star=(x,y,s,c)=>p(`M${x} ${y-s} l${s*.3} ${s*.7} ${s*.7} ${s*.3} -${s*.7} ${s*.3} -${s*.3} ${s*.7} -${s*.3} -${s*.7} -${s*.7} -${s*.3} ${s*.7} -${s*.3}Z`,c);
const face=c=>e(32,32,22,19,c);
const collar=(c,trim)=>p('M10 58 Q12 49 23 47 L41 47 Q52 49 54 58 Q32 63 10 58Z',c)+
  p('M22 47 L32 54 L42 47 L38 57 L32 54 L26 57Z',trim);
const smile=l('M27 41 Q32 46 37 41');
const muzzle=c=>e(32,40,11,7,c);
const nose=p('M28 37 Q32 35 36 37 L32 41Z','#664254')+l('M32 41 Q29 45 26 43 M32 41 Q35 45 38 43');
export const HERO_PORTRAITS=[
 // Mira, a firefly-helmeted explorer in a teal spotted hood.
 collar('#409d96','#f5c35c')+
 p('M9 37 Q4 18 17 12 Q32 4 47 12 Q60 18 55 38 L50 49 L14 49Z','#48a69c')+
 l('M20 13 L16 6 M44 13 L48 6')+d(17,18,2.2,'#e9a35d')+d(25,12,2,'#e9a35d')+d(43,13,2.1,'#e9a35d')+d(53,20,2.2,'#e9a35d')+e(15,5,3,3,'#f4c457')+e(49,5,3,3,'#f4c457')+
 e(12,24,3,4,'#f2ad70')+e(52,24,3,4,'#f2ad70')+
 e(32,32,17,17,'#b96e4e')+p('M15 26 Q17 13 32 14 Q45 13 49 26 Q41 24 36 19 Q27 27 15 26Z','#573c42')+
 eye(25,32)+eye(39,32)+blush('#d88275')+l('M28 39 Q32 43 36 39')+star(32,54,3,'#f6ce63'),
 // Caped cat with an amethyst mask and a gold clasp.
 p('M14 30 Q6 38 4 57 L23 53 L41 53 L60 57 Q58 38 50 30Z','#7855a0')+
 collar('#408d9a','#efbd56')+p('M10 28 L9 7 L25 19 L39 19 L55 7 L54 29Z','#d69359')+
 face('#f1af69')+p('M13 28 Q22 22 32 28 Q42 22 51 28 L47 36 Q41 39 35 33 L29 33 Q23 39 17 36Z','#8058a1')+
 eye(23,31)+eye(41,31)+p('M28 38 L36 38 L32 41Z','#cf7779')+l('M32 41 Q28 45 25 42 M32 41 Q36 45 39 42')+star(32,54,3,'#ffe091'),
 // Floppy-eared rescue pup, with a coral helmet and sea-green scarf.
 collar('#389c93','#f3c45c')+
 p('M18 19 Q7 12 5 27 Q3 43 13 44 Q20 40 22 26Z','#9a6049')+
 p('M46 19 Q57 12 59 27 Q61 43 51 44 Q44 40 42 26Z','#9a6049')+
 face('#edbc83')+e(32,40,12,8,'#ffe0b1')+eyes(31)+nose+
 p('M10 22 Q12 7 32 6 Q52 7 54 22 L47 24 Q32 19 17 24Z','#e47b62')+
 p('M10 22 Q32 17 54 22 L51 26 Q32 22 13 26Z','#f5b36d')+star(32,15,4,'#f9d989'),
 // Pointed-eared pilot dog, with a sky-blue visor.
 collar('#7187b2','#f3c65e')+p('M11 26 L12 6 L26 18 L38 18 L52 6 L53 26Z','#798fa6')+
 p('M15 12 L17 23 L24 19Z','#efb3a2')+p('M49 12 L40 19 L47 23Z','#efb3a2')+
 face('#a6bbc8')+p('M14 23 Q32 15 50 23 L49 29 Q32 25 15 29Z','#5d779b')+
 e(23,26,7,5,'#8dd6d2')+e(41,26,7,5,'#8dd6d2')+
 e(32,41,12,8,'#e2d6bc')+eye(23,26)+eye(41,26)+nose+star(32,54,3,'#ffe29c'),
 // Pig explorer, wide canvas hat and a mint neckerchief.
 collar('#4e9b91','#f5c666')+e(14,18,8,9,'#ee9aa1')+e(50,18,8,9,'#ee9aa1')+
 face('#f4adb0')+eyes(31)+e(32,40,12,8,'#e98294')+d(27,40,1.8)+d(37,40,1.8)+
 p('M14 19 Q15 7 32 7 Q49 7 50 19Z','#e9b76d')+
 p('M7 20 Q32 13 57 20 L54 24 Q32 20 10 24Z','#f5cc85')+
 p('M17 16 Q32 12 47 16 L48 19 Q32 16 16 19Z','#5c9b90'),
 // Bear aviator, copper goggles and a red scarf.
 collar('#6588a4','#e98165')+e(15,16,9,9,'#aa714c')+e(49,16,9,9,'#aa714c')+
 e(15,16,4,4,'#e5a985')+e(49,16,4,4,'#e5a985')+face('#c78b5d')+
 muzzle('#f3c792')+eyes(31)+nose+
 p('M12 20 Q32 10 52 20 L50 24 Q32 18 14 24Z','#895b48')+
 e(23,17,8,6,'#e6ae69')+e(41,17,8,6,'#e6ae69')+
 e(23,17,5,3,'#8bc9c6')+e(41,17,5,3,'#8bc9c6'),
 // Rabbit gardener, tall ears and a leaf hat.
 collar('#6ca775','#f5ca75')+p('M18 24 Q9 4 17 3 Q24 2 28 23Z','#eed0b7')+
 p('M36 23 Q40 2 47 3 Q55 5 46 24Z','#eed0b7')+
 l('M19 8 L24 19 M45 8 L40 19')+face('#f4d4bb')+eyes(31)+blush()+nose+
 p('M28 16 Q30 7 40 9 Q38 17 28 16Z','#7dbb76')+l('M27 19 L34 13'),
 // Unicorn, a curled lilac mane and a striped amber horn.
 collar('#8b75b5','#f3bbd0')+p('M10 37 Q4 22 16 15 L16 7 L27 16 L38 16 L49 7 L50 17 Q61 24 53 40 L49 48 L16 48Z','#ab85cb')+
 face('#eee0ee')+p('M28 18 L32 3 L37 18Z','#f4c368')+l('M30 13 L35 15 M31 9 L34 11')+
 p('M13 25 Q17 14 30 19 Q39 15 49 23 Q42 21 36 27 Q30 22 22 27Z','#9e75bf')+
 eyes(33)+blush('#e8a0c2')+smile+star(32,54,3,'#ffdb79'),
 // Round-faced robot, with a little antenna and illuminated screen.
 collar('#557d9d','#73c5bd')+l('M32 13 L32 6')+e(32,5,3,3,'#f3c45d')+
 r(6,24,7,14,3,'#d79d67')+r(51,24,7,14,3,'#d79d67')+
 r(10,13,44,36,11,'#84b6ba')+r(15,19,34,23,8,'#305d68')+
 d(24,29,3,'#f4d272')+d(40,29,3,'#f4d272')+l('M27 36 Q32 39 37 36')+
 d(17,45,1.8,'#f7ca66')+d(47,45,1.8,'#e87b68')+star(32,55,3,'#f8d47e'),
 // Otter sailor, round ears, cream muzzle, striped cap.
 collar('#578eab','#f5c96f')+e(14,21,7,7,'#a66c4f')+e(50,21,7,7,'#a66c4f')+
 face('#bc855f')+e(32,39,15,10,'#edc798')+eyes(30)+nose+
 p('M15 17 Q19 6 32 7 Q45 6 49 17Z','#f5e6c7')+
 p('M14 17 Q32 13 50 17 L48 21 Q32 18 16 21Z','#578dab')+d(32,12,2,'#e7a959'),
 // Fox astronomer, midnight hood and a crescent pin.
 p('M9 34 Q4 14 17 10 L25 18 L39 18 L49 10 Q60 15 55 35 L51 49 L13 49Z','#596fa0')+
 collar('#6372a4','#e7ba6a')+p('M12 26 L11 8 L25 19 L39 19 L53 8 L52 26Z','#df8448')+
 face('#ec9954')+p('M11 33 Q22 34 32 45 Q42 34 53 33 Q50 49 32 51 Q14 49 11 33Z','#ffe0a7')+
 eyes(30)+p('M28 39 Q32 36 36 39 L32 43Z','#593e4a')+star(49,17,4,'#f8d571'),
 // Hedgehog baker, round spines and a puffed baker's hat.
 p('M6 43 L4 31 L9 27 L7 20 L15 20 L18 12 L25 15 L32 9 L39 15 L46 12 L49 20 L57 20 L55 27 L60 31 L58 43 L50 52 L14 52Z','#a77760')+
 collar('#c98062','#f5c66b')+e(32,33,20,17,'#eac49b')+eyes(32)+blush()+smile+
 p('M18 19 L18 13 Q12 9 18 5 Q23 1 28 6 Q32 1 37 6 Q44 1 48 7 Q52 13 45 16 L45 20Z','#fff0cf')+
 p('M17 18 Q32 15 46 18 L46 22 Q32 19 17 22Z','#e4ae6e'),
 // Raccoon inventor, round spectacles and a turquoise collar.
 collar('#428e91','#efbf67')+e(15,17,8,8,'#6c6679')+e(49,17,8,8,'#6c6679')+
 face('#a5a5b3')+p('M11 29 Q22 23 32 29 Q42 23 53 29 L49 38 Q40 41 33 35 L31 35 Q24 41 15 38Z','#61566c')+
 e(23,31,7,7,'#b7d4d1')+e(41,31,7,7,'#b7d4d1')+l('M30 30 Q32 28 34 30')+
 eye(23,31)+eye(41,31)+p('M28 39 L36 39 L32 43Z','#514353')+l('M27 45 Q32 48 37 45'),
 // Owl guide, leaf-shaped brow feathers and amber eyes.
 collar('#6e9d78','#edbd70')+p('M10 28 L9 10 L24 17 Q32 13 40 17 L55 10 L54 28Z','#9a7059')+
 face('#bb9270')+e(22,31,11,12,'#f1d4a0')+e(42,31,11,12,'#f1d4a0')+
 eye(22,31)+eye(42,31)+p('M28 37 L36 37 L32 44Z','#e89c46')+
 p('M13 21 Q18 13 30 21 Q21 19 15 26Z','#789975')+
 p('M34 21 Q46 13 51 21 L49 26 Q43 19 34 21Z','#789975')+l('M23 49 L26 46 L29 49 M35 49 L38 46 L41 49')
];
