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
export const KEY='hidden-hunt-v1';
export function empty(){return {level:0,found:levels.map(()=>[]),muted:false};}
export function hydrate(raw){let data;try{data=JSON.parse(raw)}catch{return empty()}if(!data||typeof data!=='object')return empty();const state=empty();state.level=Number.isInteger(data.level)?Math.min(9,Math.max(0,data.level)):0;state.muted=data.muted===true;state.found=levels.map((l,i)=>Array.from(new Set(Array.isArray(data.found?.[i])?data.found[i].filter(id=>l.targets.some(t=>t.id===id)):[])));return state}
export function find(state,id){const found=state.found[state.level];if(found.includes(id)||!levels[state.level].targets.some(t=>t.id===id))return false;found.push(id);return true;}
export function complete(state,l=state.level){return state.found[l].length===levels[l].targets.length}
