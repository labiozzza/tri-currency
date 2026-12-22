// Fresh 64px original storybook stickers for IDs 26–41. Silhouettes,
// not only hue, distinguish the designs on the smallest stacked boards.
export const FRIEND_NAMES=[
 'Черепашка','Китёнок','Осьминожка','Крабик','Бабочка','Стрекоза','Улитка','Хамелеон',
 'Медуза','Жёлудь','Месяц','Грибочек','Облачко','Морская звезда','Кактус','Клубничка'
];
const ink='#49394c';
const st='stroke="'+ink+'" stroke-width="2.15" stroke-linecap="round" stroke-linejoin="round"';
const p=(d,c)=>'<path d="'+d+'" fill="'+c+'" '+st+'/>';
const e=(x,y,a,b,c)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+b+'" fill="'+c+'" '+st+'/>';
const l=d=>p(d,'none');
const d=(x,y,r=2.2,c=ink)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
const eye=(x,y)=>d(x,y)+d(x-.65,y-.8,.68,'#fff9ed');
const eyes=(x,y,w=14)=>eye(x,y)+eye(x+w,y);
const smile=(x,y)=>l('M'+x+' '+y+'q3 4 6 0');
const blush=(x,y)=>d(x,y,2.2,'#ee8f96');
export const FRIEND_PORTRAITS=[
 // Turtle: a domed geometric shell, feet and a bright raised head.
 p('M10 43 Q4 42 5 46 L13 49 L50 48 Q55 51 58 47 L53 42Z','#79aa59')+
 e(17,49,6,4,'#8cbe64')+e(42,49,7,4,'#8cbe64')+
 p('M9 44 Q7 26 23 19 Q38 14 50 33 L47 45 Q29 50 9 44Z','#3f956e')+
 p('M17 39 L22 27 L34 24 L43 31 L39 42 L25 44Z','#d8d966')+l('M22 27 L23 20 M43 31 L49 33 M25 44 L22 47')+
 e(51,34,8.5,8,'#a4c86d')+eye(54,32)+blush(51,37)+smile(51,38),
 // Whale: tail, water spout and smiling navy face.
 p('M10 40 Q2 31 5 24 Q14 25 18 32 Q22 24 29 23 Q32 31 24 41Z','#4594bc')+
 p('M11 43 Q15 34 25 35 Q26 23 38 21 Q55 17 59 33 Q65 53 40 55 Q19 55 11 43Z','#6bbada')+
 p('M30 45 Q39 45 42 49 Q38 55 33 52Z','#428eba')+eye(47,34)+blush(53,39)+smile(43,43)+l('M41 20 Q40 12 34 11 M42 19 Q45 10 50 12')+d(34,9,1.9,'#68badb')+d(51,10,1.9,'#68badb'),
 // Octopus: curled violet tentacles, wide scalloped outline.
 p('M14 37 Q12 20 21 15 Q32 7 44 16 Q53 21 50 37 Q60 37 60 44 Q59 51 52 49 Q51 55 44 54 Q40 53 40 47 Q38 59 32 58 Q26 58 26 48 Q24 56 18 54 Q12 53 14 47 Q4 52 4 45 Q4 39 14 37Z','#b784d5')+
 eyes(25,31)+blush(20,36)+blush(44,36)+smile(29,39)+d(26,21,2.2,'#e1b3e7')+d(34,19,1.5,'#e1b3e7'),
 // Crab: asymmetric open claws and orange sea-red shield.
 p('M18 37 Q6 40 5 33 Q1 26 8 17 Q9 26 14 27 Q14 20 18 20 Q25 25 21 34Z','#e98462')+
 p('M46 37 Q58 40 59 33 Q63 26 56 17 Q55 26 50 27 Q50 20 46 20 Q39 25 43 34Z','#e98462')+
 l('M18 43 L8 47 M19 47 L13 52 M46 43 L56 47 M45 47 L51 52 M25 31 L23 23 M39 31 L41 23')+
 e(32,41,18,12,'#ef9c61')+eye(23,22)+eye(41,22)+smile(29,43),
 // Butterfly: large coral wings above mint lower wings.
 p('M29 32 Q14 7 6 15 Q2 27 16 37 Q5 45 13 53 Q21 56 30 43Z','#f08ca8')+
 p('M35 32 Q50 7 58 15 Q62 27 48 37 Q59 45 51 53 Q43 56 34 43Z','#f08ca8')+
 p('M15 40 Q12 52 22 49 L29 40Z','#8bd6b6')+p('M49 40 Q52 52 42 49 L35 40Z','#8bd6b6')+
 e(16,25,5,6,'#fbe2a3')+e(48,25,5,6,'#fbe2a3')+e(32,38,4.5,13,'#68546c')+e(32,24,6,6,'#f7c173')+eyes(30,24,4)+l('M29 19 L25 12 M35 19 L39 12'),
 // Dragonfly: long striped body with four narrow sky wings.
 p('M30 29 Q10 14 5 20 Q2 28 27 34 Q4 34 10 41 Q16 46 30 38Z','#b7e2f3')+
 p('M34 29 Q54 14 59 20 Q62 28 37 34 Q60 34 54 41 Q48 46 34 38Z','#b7e2f3')+
 p('M27 23 Q32 20 37 23 L35 49 Q33 57 31 57 Q28 55 28 49Z','#65b3a5')+
 e(32,19,9,7,'#79c5b2')+eyes(28,19,8)+l('M28 31 L36 31 M28 39 L36 39 M29 47 L35 47'),
 // Snail: golden spiral shown at larger scale than the mouth.
 p('M7 44 Q10 41 42 42 Q43 33 45 29 Q52 26 57 34 L59 47 Q56 52 42 52 L9 51Z','#a5b96c')+
 e(27,34,17,15,'#e5ad62')+l('M28 40 Q38 40 36 32 Q33 25 25 27 Q18 30 20 35 Q23 39 28 35 L26 33')+
 l('M47 30 L44 23 M53 30 L56 22')+eye(45,23)+eye(56,22)+smile(49,42),
 // Chameleon: angular turquoise reptile and curled striped tail.
 p('M17 38 Q4 35 5 46 Q7 57 18 56 Q23 54 21 48 Q18 43 13 46 Q11 49 14 51 M17 32 Q22 22 36 29 Q37 19 48 18 Q57 21 59 29 L56 38 Q51 44 45 39 L29 42 Q22 47 17 38Z','#64b9a0')+
 l('M30 41 L34 48 L40 48 M45 39 L48 47 L54 47 M24 30 L24 39 M31 28 L31 39')+e(49,27,4,5,'#cde9b6')+eye(50,27)+smile(50,34),
 // Jellyfish: turquoise cap with trailing gold-purple streamers.
 p('M10 34 Q11 12 32 11 Q53 12 54 34 Q48 44 39 37 Q32 43 24 37 Q15 42 10 34Z','#79c9ce')+
 l('M16 39 Q11 45 17 52 Q20 57 17 59 M26 39 Q22 45 27 50 Q31 57 27 59 M37 39 Q40 44 36 49 Q33 55 37 59 M47 39 Q54 45 47 53 L49 58')+
 eyes(25,29)+blush(20,32)+blush(44,32)+smile(29,33)+l('M18 25 Q22 17 30 18'),
 // Oak acorn: brown crosshatched hat, vertical yellow oval and leaf accent.
 p('M26 23 Q22 12 19 8 Q32 5 36 17 Q40 8 52 9 Q52 20 38 25Z','#77a96a')+
 p('M16 30 Q14 45 26 54 L32 59 L39 54 Q51 44 48 30Z','#edbe78')+
 p('M11 32 Q10 19 32 17 Q53 18 53 32 Q32 41 11 32Z','#b77954')+l('M18 29 L23 23 M27 30 L32 21 M36 30 L41 23 M43 32 L48 27')+
 eyes(26,42,12)+smile(29,48),
 // Moon: a true crescent and separate little companion star.
 p('M44 8 Q26 14 27 30 Q28 47 47 48 Q37 58 23 55 Q8 52 7 35 Q5 16 22 9 Q33 4 44 8Z','#f6ca63')+
 p('M50 19 L53 25 L59 27 L53 30 L50 37 L47 30 L41 27 L47 25Z','#c68bd8')+
 eye(18,34)+blush(18,40)+smile(19,43),
 // Mushroom: wide striped cap over a pale stem.
 p('M24 33 L22 49 Q23 56 32 56 Q42 56 42 49 L38 33Z','#f5d6a4')+
 p('M6 34 Q8 14 27 10 Q48 7 57 28 Q61 38 49 40 Q31 41 13 39 Q6 38 6 34Z','#cf6f81')+
 e(22,24,5,4,'#fae6b0')+e(38,19,4,4,'#fae6b0')+d(47,29,3,'#fae6b0')+eyes(27,46,10)+smile(29,50),
 // Cloud: white billows and three drops.
 p('M14 42 Q4 42 5 33 Q5 25 16 23 Q17 13 28 12 Q40 10 43 22 Q57 21 59 33 Q60 42 50 43Z','#d9e9f4')+
 eyes(25,33)+blush(19,36)+blush(44,36)+smile(29,37)+p('M19 47 Q11 56 19 58 Q27 57 19 47Z','#8ebbea')+
 p('M36 47 Q29 54 36 57 Q43 56 36 47Z','#8ebbea')+p('M49 47 Q43 52 49 55 Q55 54 49 47Z','#8ebbea'),
 // Starfish: sun-yellow pentaradial silhouette, dotted tips.
 p('M32 6 Q35 5 39 21 L55 23 Q61 24 56 29 L44 39 L48 54 Q49 58 43 55 L32 47 L19 56 Q14 58 16 53 L19 38 L7 29 Q3 24 9 23 L24 21Z','#efac58')+
 eyes(26,32,12)+smile(29,39)+d(32,14,2,'#ffe1a0')+d(15,27,2,'#ffe1a0')+d(50,27,2,'#ffe1a0')+d(20,49,2,'#ffe1a0')+d(44,49,2,'#ffe1a0'),
 // Potted cactus: geometric upright shape and pink flower.
 p('M26 44 L25 20 Q25 12 32 12 Q41 12 41 21 L41 29 Q48 28 48 22 Q48 19 51 19 Q56 18 56 24 Q57 38 41 38 L41 45Z','#76bb87')+
 p('M25 38 Q10 40 9 26 Q8 21 13 20 Q18 19 18 25 Q17 30 25 30Z','#76bb87')+
 e(32,10,4,5,'#e58cae')+d(32,10,1.8,'#f8d373')+
 p('M19 44 L45 44 L41 58 L23 58Z','#d8885e')+eyes(28,31,8)+smile(29,37)+l('M26 51 L38 51'),
 // Strawberry: heart silhouette, seeds and distinct green crown.
 p('M12 24 Q18 15 32 21 Q48 15 54 26 Q61 37 43 52 Q35 61 29 56 Q9 47 9 34Z','#e47780')+
 p('M32 23 L26 14 L30 7 L34 16 L47 11 L43 21 L36 26 L29 24 L18 18 L16 12Z','#78ad72')+
 eyes(25,33)+smile(31,42)+d(19,30,1.25,'#f9dc9d')+d(47,29,1.25,'#f9dc9d')+d(22,44,1.25,'#f9dc9d')+d(43,46,1.25,'#f9dc9d')+d(33,51,1.25,'#f9dc9d')
];
