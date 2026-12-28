import {embeddedTargets} from './embedded-targets.js?v=20261228-native-sfx-hidden';
export const items=['Гриб','Уточка','Бабочка','Рыбка','Морковь','Труба','Клубника','Воздушный змей','Бантик','Осьминог','Груша','Лисёнок','Сердце','Зонтик','Телескоп','Звёздочка','Леденец','Носок'];
export const titles=['Пекарня','Цветочная лавка','Мастерская художника','Лето у моря','Книжный уголок','Горный домик','Ярмарка чудес','Лаборатория','Вокзал','Волшебный чердак'];
const counts=[7,8,9,10,11,12,13,14,16,18];
// Each placement is composed against the corresponding generated room, on
// shelves, table tops, furniture, walls or floor rather than a random grid.
const placements=[
 [[68,14],[89,23],[53,49],[61,59],[31,82],[16,61],[91,79]],
 [[21,23],[44,37],[88,33],[30,64],[61,51],[18,84],[87,68],[70,88]],
 [[19,41],[52,46],[74,13],[89,36],[34,69],[14,79],[69,74],[89,83],[53,91]],
 [[24,17],[71,29],[90,36],[14,53],[49,60],[80,62],[33,73],[53,81],[89,79],[67,94]],
 [[14,19],[40,12],[87,24],[44,43],[79,48],[11,60],[33,61],[62,63],[90,68],[21,86],[63,90]],
 [[18,19],[52,19],[69,30],[90,22],[11,49],[41,49],[63,48],[89,57],[19,73],[46,76],[76,89],[94,84]],
 [[13,18],[38,20],[68,18],[86,34],[13,40],[31,44],[67,45],[86,57],[16,65],[40,70],[62,73],[92,83],[33,91]],
 [[17,20],[49,12],[88,22],[16,43],[40,38],[62,32],[82,43],[11,63],[31,64],[54,60],[87,67],[19,83],[60,84],[91,90]],
 [[18,13],[42,20],[65,14],[86,22],[14,36],[36,39],[59,42],[85,46],[23,58],[48,59],[72,63],[90,70],[12,82],[35,84],[60,84],[81,91]],
 [[14,15],[34,13],[57,16],[82,16],[14,34],[34,37],[57,36],[82,37],[10,54],[28,54],[48,56],[69,54],[91,56],[16,75],[35,77],[55,78],[76,78],[91,90]]
];
const ordering=[7,13,5,16,1,9,3,17,12,8,2,10,15,0,6,4,11,14];
export const levels=titles.map((title,l)=>{
 const count=counts[l];
 const targets=Array.from({length:count},(_,i)=>{
  const id=(ordering[i]+l*5)%18;
  const [x,y]=placements[l][i];
  const size=([9.7,9.7,9.5,9.3,9.1,8.9,8.7,8.4,8.0,7.7][l]) + ((i*13+l)%5-2)*.25;
  return {id,x,y,size,angle:((i*17+l*11)%29)-14};
 });
 return {title,targets,art:'./assets/scene-'+(l+1)+'.webp'};
});
// Keep levels 1–10 and their original IDs, positions, sizes and art unchanged.
// Pack 2 introduces 18 newly generated objects, using IDs 18–35.
items.push('Фламинго','Чайник','Божья коровка','Ракушка','Маска','Подсолнух','Лягушка','Будильник','Варежки','Морской конёк','Апельсин','Скрипка','Фонарик','Катушка','Крендель','Кактус','Ракета','Яблоко');
const newTitles=['Магазин игрушек','Обсерватория','Подводный мир','Каюта капитана','Вагон-ресторан','Зимняя мастерская','За кулисами','Зачарованный лес','Музыкальная студия','Чайный сад'];
const newCounts=[10,11,12,13,14,15,16,17,18,18];
// Positions are individually placed against the generated artwork's visible
// shelves, furniture, tree branches, stone ledges and other surfaces.
const newPlacements=[
 [[27,30],[50,25],[88,18],[65,44],[16,58],[35,49],[65,60],[22,78],[69,82],[88,90]],
 [[12,27],[32,26],[79,33],[94,43],[21,54],[43,61],[65,59],[85,70],[8,82],[44,85],[76,89]],
 [[13,22],[32,31],[48,23],[86,34],[12,49],[31,53],[72,58],[90,66],[18,73],[59,75],[74,83],[93,90]],
 [[16,14],[46,16],[83,21],[20,37],[47,42],[67,47],[91,52],[13,63],[43,61],[66,73],[91,80],[18,87],[48,90]],
 [[20,13],[48,15],[72,22],[15,36],[51,35],[69,39],[90,48],[13,61],[36,56],[53,66],[85,68],[25,79],[52,88],[76,91]],
 [[12,21],[36,19],[85,19],[15,37],[36,40],[60,42],[86,43],[13,63],[37,61],[60,62],[88,64],[15,83],[41,83],[65,84],[89,91]],
 [[9,22],[31,14],[51,22],[85,19],[15,43],[38,37],[62,42],[89,44],[14,60],[35,58],[59,58],[84,67],[14,82],[36,84],[60,88],[85,90]],
 [[12,16],[34,16],[58,15],[84,17],[12,36],[34,38],[59,37],[84,39],[11,58],[33,58],[57,61],[83,62],[12,80],[35,82],[57,81],[79,83],[91,92]],
 [[13,14],[35,13],[62,14],[86,18],[11,33],[34,34],[59,34],[82,38],[92,51],[12,54],[35,57],[57,56],[80,61],[12,79],[34,79],[57,81],[80,82],[92,92]],
 [[11,17],[33,14],[57,13],[82,18],[11,37],[33,36],[56,37],[79,38],[91,52],[12,58],[34,56],[58,57],[80,64],[12,79],[34,79],[57,81],[79,83],[91,92]]
];
titles.push(...newTitles);
levels.push(...newTitles.map((title,l)=>({title,art:'./assets/scene-'+(l+11)+'.webp',targets:Array.from({length:newCounts[l]},(_,i)=>{const id=18+(ordering[i]+l*7)%18;const [x,y]=newPlacements[l][i];return {id,x,y,size:8.8-l*.13+((i*13+l)%5-2)*.22,angle:((i*17+l*11)%29)-14}})})));
// The original level/target identities are unchanged. Geometry and labels now
// refer to the actual objects already drawn inside each scene, not icon sprites.
for (let index=0;index<levels.length;index++){
 const level=levels[index],embedded=embeddedTargets[index+1];
 if (!embedded || embedded.length!==level.targets.length) throw new Error('Incomplete embedded scene: '+(index+1));
 const byId=new Map(embedded.map(target=>[target.id,target]));
 level.targets=level.targets.map(target=>{
  if(!byId.has(target.id))throw new Error('Missing embedded object: '+(index+1)+'/'+target.id);
  return {...byId.get(target.id)};
 });
}
export const KEY='hidden-hunt-v1';
export function empty(){return {level:0,found:levels.map(()=>[]),muted:false};}
export function hydrate(raw){let data;try{data=JSON.parse(raw)}catch{return empty()}if(!data||typeof data!=='object')return empty();const state=empty();state.level=Number.isInteger(data.level)?Math.min(levels.length-1,Math.max(0,data.level)):0;state.muted=data.muted===true;state.found=levels.map((l,i)=>Array.from(new Set(Array.isArray(data.found?.[i])?data.found[i].filter(id=>l.targets.some(t=>t.id===id)):[])));return state}
export function find(state,id){const found=state.found[state.level];if(found.includes(id)||!levels[state.level].targets.some(t=>t.id===id))return false;found.push(id);return true;}
export function complete(state,l=state.level){return state.found[l].length===levels[l].targets.length}
