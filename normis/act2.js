// Act II quest state, additive to original campaign.
import {chooseDialogue,validateDialogue} from './dialogue.js?asset=0f05357661bdba26db0efd4c6c625183bef25cabdb99c4cfe3d95ab7b27c7ee4';
export const ACT2_SCHEMA=1;
const pos=(x,y)=>({x,y}), key=p=>p.x+','+p.y, distance=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
export const REGIONS={capital:{name:'Белокаменный посад',bg:'arena.webp',blocked:['8,3','8,4','3,2','4,2','10,2','17,2']},marsh:{name:'Туманная переправа',bg:'story-forest-road.webp',blocked:['10,1','10,2','10,3','10,4','10,6','10,7','10,8','10,9']},grave:{name:'Погост трёх колоколов',bg:'story-ruined-watchpost.webp',blocked:['8,1','9,1','10,1','11,1','12,1','13,1']},keep:{name:'Крепость Чёрного Звона',bg:'story-ruined-watchpost.webp',blocked:['9,2','9,3','9,4','9,5','9,7','9,8','9,9']}};
const n=(region,x,y,name,family)=>({region,x,y,name,family});
export const POINTS={marshal:n('capital',5,4,'Воевода Доброгнев','shield'),witness:n('capital',6,7,'Мирослава','peasant'),bell:n('capital',11,4,'Треснувший колокол','cleric'),apoth:n('capital',14,7,'Травница Рада','cleric'),vlas:n('capital',15,4,'Влас','peasant'),infirm:n('capital',9,8,'Лазарет','cleric'),captain:n('capital',17,7,'Капитан ворот','sword'),north:n('capital',18,8,'Северная дорога','peasant'),
 ferry:n('marsh',5,6,'Паромщик Никифор','peasant'),willow:n('marsh',7,3,'Метка на иве','peasant'),ambush:n('marsh',13,2,'Дозор разбойников','sword'),shrine:n('marsh',15,4,'Затопленная часовня','cleric'),scouts:n('marsh',14,8,'Разведчик Яромир','sword'),herb:n('marsh',4,8,'Лунная трава','peasant'),marshgate:n('marsh',18,7,'Старая тропа','peasant'),returncapital:n('marsh',1,8,'Дорога в посад','peasant'),
 caretaker:n('grave',4,5,'Смотритель Фома','cleric'),stones:n('grave',7,7,'Безымянная могила','peasant'),deserter:n('grave',10,5,'Беглый ученик','mage'),altar:n('grave',15,5,'Алтарь колоколов','cleric'),crypt:n('grave',16,8,'Вскрытый склеп','skeleton'),cultist:n('grave',15,2,'Жрец Чёрного Звона','mage'),gravegate:n('grave',18,7,'Ворота крепости','shield'),returnmarsh:n('grave',1,8,'Обратная тропа','peasant'),
 sentry:n('keep',4,5,'Часовой проклятых','skeleton'),prisoner:n('keep',7,7,'Пленник Борис','peasant'),cellar:n('keep',11,8,'Подземная дверь','peasant'),conduit:n('keep',13,5,'Чёрный обелиск','mage'),ward:n('keep',16,3,'Последний заслон','shield'),necromancer:n('keep',17,8,'Морок','necromancer'),returngrave:n('keep',1,8,'Дорога на погост','peasant')};
const battle=(id,title,region,enemies,gold,undead=[])=>({id,title,region,part:'Акт II',training:false,goals:[],deploy:true,arena:['capital','keep'].includes(region)?'arena':'arena-forest',enemies:enemies.map(([key,level,name])=>({key,level,name})),gold,undead});
export const BATTLES={
patrol:battle('patrol','Заражённый патруль','capital',[['100000',1,'Проклятый мечник'],['010000',1,'Заражённый стрелок']],32),
ferry:battle('ferry','Бой у переправы','marsh',[['100100',2,'Разбойник'],['010000',1,'Дозорный']],38),
ambush:battle('ambush','Ловушка в тумане','marsh',[['010010',2,'Засадник'],['100100',2,'Душегуб'],['001000',1,'Колдун']],48),
scouts:battle('scouts','Спасение дозора','marsh',[['100000',2,'Мертвец'],['000100',2,'Страж']],36,[0,1]),
crypt:battle('crypt','Склеп костей','grave',[['100100',2,'Костяной страж'],['010100',2,'Костяной стрелок'],['001000',2,'Проводник душ']],54,[0,1]),
cultist:battle('cultist','Круг послушников','grave',[['002000',2,'Тёмный послушник'],['100100',2,'Телохранитель'],['001001',2,'Порченый целитель']],48),
sentry:battle('sentry','Часовые крепости','keep',[['100200',3,'Костяной рыцарь'],['010100',2,'Костяной стрелок']],55,[0,1]),
ward:battle('ward','Заслон Морока','keep',[['100200',3,'Костяной щитоносец'],['010100',2,'Костяной стрелок'],['002000',2,'Хранитель печати']],65,[0,1]),
boss:battle('boss','Морок, хозяин Чёрного Звона','keep',[['003010',4,'Морок'],['100200',3,'Костяной рыцарь'],['010100',2,'Костяной стрелок'],['001010',2,'Служитель Морока']],120,[1,2])};
const o=(id,text,effect=null,when=null,next=null)=>({id,text,effect,when,next}), l=(text,...options)=>({text,options:[...options,o('leave','Уйти.')]});
export const D={};

Object.assign(D,{
marshal:{start:l('Из трёх деревень пропали люди. Мёртвые выходят из могил; кто-то носит знак Чёрного Звона. Поможешь?',o('swear','Помогу защитить людей.','oath',null,'sworn'),o('ask','Почему стража не справляется?',null,null,'why'),o('payment','Я работаю за вознаграждение.','contract',null,'sworn')),why:l('Капитан боится паники. Возьми показания Мирославы и осмотри колокол.',o('swear','Клянусь помочь.','oath',null,'sworn')),sworn:l('Собери две независимые улики. Если захочешь, зачисти заражённый патруль.',o('patrol','Зачистить заражённый патруль.','battle:patrol','!won:patrol'))},
witness:{start:l('Я видела человека с чёрной печатью. Но стража считает меня сумасшедшей. Мой брат пропал на переправе.',o('listen','Выслушать и пообещать найти брата.','witnessAid',null,'found'),o('press','Потребовать только имя.','witnessPress',null,'found')),found:l('Его называли Морок. Он пошёл к погосту. Брат знал тайную дорогу в крепость.')},
bell:{start:l('Трещина колокола покрыта сажей; под ней выгравирована обратная руна.',o('inspect','Снять оттиск руны.','bell',null,'done')),done:l('Оттиск совпадает с символом Чёрного Звона.')},
apoth:{start:l('Мне нужны листья лунной травы из болот. Принесёшь — приготовлю противоядие.',o('accept','Возьмусь за траву.','herbQuest',null,'herb'),o('deliver','Передать найденную траву.','deliverHerb','herb&!deliveredHerb')),herb:l('Трава растёт в тени ив. Принеси один пучок. Награда — 25 золотых.')},
vlas:{start:l('У меня есть настоящее снаряжение: оружие, доспехи и амулеты.',o('trade','Посмотреть товары.','trade'))},
infirm:{start:l('Лазарет переполнен. Можешь передать 15 золотых на лекарства. Здесь же дружина может провести ночь.',o('donate','Пожертвовать 15 золотых.','donate','!donated&gold:15','thanks'),o('rest','Отдохнуть до следующего дня.','rest')),thanks:l('Жители получили помощь и стали доверять отряду.')},
captain:{start:l('Ворота закрыты. Две улики — и я пропущу отряд.',o('show','Показать улики.','permit','clues:2','open'),o('patrol','Зачистить заражённый патруль.','battle:patrol','!won:patrol')),open:l('Можете идти на север. Вернуться можно в любое время.')},
north:{start:l('За воротами начинается туманная дорога.',o('go','Выйти к переправе.','travel:marsh','permit'))},
ferry:{start:l('Паром захватили разбойники. Заплати 25 золотых, разбей стражу или отыщи брод по метке на иве.',o('pay','Заплатить 25 золотых.','ferryPay','gold:25&!cross','open'),o('fight','Выбить разбойников.','battle:ferry','!won:ferry&!cross'),o('ford','Использовать тайный брод.','ford','willow&!cross','open')),open:l('Переправа открыта. Ищи разведчика и дорогу к погосту.')},
willow:{start:l('На иве вырезана стрела. Камни под водой образуют скрытый брод.',o('take','Запомнить маршрут и оттиск.','willow',null,'done')),done:l('Ты знаешь тайный брод.')},
ambush:{start:l('В тумане виден разбойничий лагерь. В мешке лежат жетоны пропавших людей.',o('fight','Напасть на лагерь.','battle:ambush','cross&!won:ambush'))},
shrine:{start:l('В часовне сохранилась светлая печать. Можно восстановить её за 10 золотых или записать руну.',o('restore','Восстановить печать.','shrine','gold:10&!shrine','done'),o('record','Записать руну.','shrineClue',null,'done')),done:l('Руна — улика. Восстановленная печать поможет очистить алтарь.')},
scouts:{start:l('Наш дозор окружён! Помоги спасти разведчиков.',o('fight','Вступить в бой.','battle:scouts','cross&!won:scouts'))},
herb:{start:l('В тени растёт лунная трава, которую искала Рада.',o('take','Набрать пучок.','herb','!herb','done')),done:l('Трава в сумке. Отнеси её в посад.')},
marshgate:{start:l('Для безопасного перехода нужны сведения от разведчика, метка на иве или победа над дозором.',o('go','Пройти к погосту.','travel:grave','cross&route'))},
returncapital:{start:l('Тропа ведёт обратно в Белокаменный посад.',o('go','Вернуться в посад.','travel:capital'))}
});

Object.assign(D,{
caretaker:{start:l('Морок потерял семью и попытался вернуть её. Выбери, будешь ли искать способ остановить или уничтожить его.',o('mercy','Хочу остановить ритуал, не убивать всех подряд.','mercy',null,'plan'),o('hard','Нужно уничтожить его силу.','hard',null,'plan')),plan:l('Изучи могилу, алтарь и поговори с беглым учеником. Склеп и культисты опасны, но можно отыскать ключ иначе.')},
stones:{start:l('На камне имя дочери Морока. Письмо говорит: он пытался вернуть её, но поднял чужие кости.',o('read','Сохранить письмо.','letter',null,'done')),done:l('Письмо может убедить некроманта остановить ритуал.')},
deserter:{start:l('Я служил Мороку. Он обещал вернуть мать, но ритуал превратил людей в пыль. Отпусти меня, и дам ключ от подземного входа.',o('forgive','Отпустить и принять ключ.','deserterMercy','!deserter','done'),o('arrest','Задержать и забрать документы.','deserterArrest','!deserter','done')),done:l('Теперь известен вход в крепость.')},
altar:{start:l('В чашах алтаря удерживаются души. Светлая руна позволяет разрушить круг без пострадавших.',o('purify','Очистить светлой печатью.','altarPure','shrine&!altar','done'),o('break','Разбить чаши.','altarBreak','!altar','done')),done:l('Источник уничтожен. Морок лишится части охраны.')},
crypt:{start:l('Из склепа идут мертвецы. Внутри спрятан запасной ключ крепости.',o('fight','Войти в склеп.','battle:crypt','!won:crypt'))},
cultist:{start:l('Морок вернёт всех погибших! Уходи, пока не поздно.',o('fight','Остановить круг послушников.','battle:cultist','!won:cultist&!cultistPeace'),o('argue','Показать письмо и убедить его уйти.','cultistPeace','letter&mercy&!cultistPeace&!won:cultist','done')),done:l('Жрец отступил. Воины крепости без его поддержки.')},
gravegate:{start:l('Крепость можно открыть ключом из склепа или через подземный вход.',o('key','Войти через главный проход.','travel:keep','key'),o('secret','Использовать подземный ход.','secretEntry','secret'))},
returnmarsh:{start:l('Можно вернуться к переправе и выполнить оставшиеся дела.',o('go','Вернуться в болота.','travel:marsh'))},
sentry:{start:l('Костяные часовые преграждают путь. Подземный вход позволяет обойти их.',o('fight','Прорываться через часовых.','battle:sentry','!won:sentry&!sentryBypass'),o('bypass','Тихо обойти по подземелью.','sentryBypass','secret&!won:sentry','done')),done:l('Путь к внутреннему двору открыт.')},
prisoner:{start:l('Брат Мирославы в клетке. Ключ у часовых; подземный вход позволяет открыть клетку изнутри.',o('free','Освободить Бориса.','freePrisoner','inner&!prisoner','done')),done:l('Борис отдаёт сведения об обелиске и вернётся в посад.')},
cellar:{start:l('Ящик припасов для ритуала. Можно уничтожить его или забрать золото, оставив часть припасов Мороку.',o('burn','Сжечь припасы.','burnSupplies','inner&!supplies','done'),o('loot','Забрать 30 золотых.','lootSupplies','inner&!supplies','done')),done:l('Погреб осмотрен. Выбор нельзя отменить.')},
conduit:{start:l('Обелиск связывает Морока с костяными стражами. Оттиск колокола или помощь Бориса позволяют разрушить его.',o('disable','Разрушить связь.','conduit','inner&obeliskClue&!conduit','done')),done:l('Костяная охрана лишилась источника силы.')},
ward:{start:l('Последний заслон охраняет Морока. Без алтаря и обелиска защитники расходятся без боя.',o('fight','Разбить заслон.','battle:ward','inner&!won:ward&!dispelWard'),o('dispel','Рассеять защиту без боя.','dispelWard','inner&altar&conduit','done')),done:l('Путь к Мороку открыт.')},
necromancer:{start:l('Морок: «Я возвращаю тех, кого отняла смерть!» За ним мерцает круг Чёрного Звона.',o('reason','Показать письмо, освобождённых и погашенные руны.','endMercy','ready&mercy&letter&altar&conduit&prisoner'),o('fight','Остановить Морока в бою.','battle:boss','ready&!won:boss'),o('ask','Почему тебе не хватает мёртвых?',null,null,'why')),why:l('За обещанием вернуть семью стоит древняя сущность. Уничтожение источников может остановить его без новой смерти.',o('back','Вернуться к выбору.',null,null,'start'))},
returngrave:{start:l('Назад к погосту. Можно вернуться, когда отряд будет готов.',o('go','Вернуться к погосту.','travel:grave'))}
});Object.values(D).forEach(validateDialogue);
export function ensureAct2(st){if(!st.act2||st.act2.schema!==ACT2_SCHEMA)st.act2={schema:ACT2_SCHEMA,region:'capital',position:pos(2,8),positions:{},flags:{},won:{},journal:[],days:1,reputation:0,battleId:null,visited:['capital'],ending:null};return st.act2}
export function enterAct2(state){const st=state.story;if(st.act!==1||!st.finished||!st.completed.some(c=>c.id==='report')||state.battle)return false;st.act=2;st.node=0;st.finished=false;ensureAct2(st);return true}
export function currentBattle(state){return BATTLES[state?.story?.act2?.battleId]||null}
const clueCount=a=>['witness','bell','willow','shrineClue','letter'].filter(k=>a.flags[k]).length;
export function condition(state,expr){if(!expr)return true;const a=ensureAct2(state.story),f=a.flags;return expr.split('&').every(raw=>{const neg=raw.startsWith('!'),k=neg?raw.slice(1):raw;let yes;if(k.startsWith('gold:'))yes=state.story.gold>=Number(k.slice(5));else if(k.startsWith('clues:'))yes=clueCount(a)>=Number(k.slice(6));else if(k.startsWith('won:'))yes=!!a.won[k.slice(4)];else if(k==='route')yes=!!(f.willow||a.won.ambush||a.won.scouts);else if(k==='inner')yes=!!(a.won.sentry||f.sentryBypass);else if(k==='obeliskClue')yes=!!(f.bell||f.prisoner);else if(k==='ready')yes=!!((a.won.sentry||f.sentryBypass)&&(a.won.ward||f.dispelWard));else yes=!!f[k];return neg?!yes:!!yes})}
function status(state){const a=ensureAct2(state.story),f=a.flags;if(a.ending)return 'Морок остановлен.';if(!f.permit)return 'Собери две улики и получи разрешение капитана.';if(!f.cross)return 'Открой переправу: бой, плата или тайный брод.';if(!f.key&&!f.secret)return 'Найди путь в крепость: ключ или тайный вход.';if(!condition(state,'inner'))return 'Преодолей часовых или обойди их.';if(!condition(state,'ready'))return 'Устрани последний заслон: бой или разрушение ритуала.';return 'Найди Морока. Улики и спасённые люди могут изменить финал.'}
const add=(a,k)=>{if(a.flags[k])return false;a.flags[k]=true;return true};
function finish(state,ending){let st=state.story,a=ensureAct2(st);if(a.ending)return false;a.ending=ending;st.finished=true;st.lastOutcome={node:'act2-final',success:true,result:ending,gold:0};st.completed.push({id:'act2-final',ending,gold:0});a.journal.push({text:ending==='mercy'?'Морок остановил ритуал; пленники спасены.':'Морок повержен. Печать погасла.'});return true}
function travel(a,region){if(!REGIONS[region])return false;a.positions[a.region]={...a.position};a.region=region;a.position=a.positions[region]||pos(2,8);if(!a.visited.includes(region))a.visited.push(region);return true}

export function applyAct2Choice(state,E,pointId,nodeId,choiceId){const a=ensureAct2(state.story),point=POINTS[pointId];if(!point||point.region!==a.region||distance(a.position,point)>1||a.ending||state.battle)return null;const graph=D[pointId],choice=graph[nodeId]?.options.find(o=>o.id===choiceId);if(!choice||!condition(state,choice.when))return null;const result=chooseDialogue(graph,nodeId,choiceId),f=a.flags,st=state.story,e=result.effect;
 if(e?.startsWith('battle:')){const id=e.slice(7);if(!BATTLES[id]||a.won[id]||a.battleId)return null;a.battleId=id}
 else if(e?.startsWith('travel:'))travel(a,e.slice(7));
 else switch(e){
 case 'oath':if(add(a,'oath'))a.reputation++;break;
 case 'contract':add(a,'contract');break;
 case 'witnessAid':if(add(a,'witness'))a.reputation++;add(a,'witnessAid');break;
 case 'witnessPress':add(a,'witness');break;
 case 'deliverHerb':if(!f.herb||!add(a,'deliveredHerb'))return null;st.gold+=25;a.reputation+=2;break;
 case 'donate':if(!add(a,'donated'))return null;st.gold-=15;a.reputation+=2;break;
 case 'rest':E.restSpells(state);a.days++;break;
 case 'ferryPay':if(!add(a,'cross'))return null;st.gold-=25;f.routePaid=true;break;
 case 'ford':if(!add(a,'cross'))return null;f.routeFord=true;break;
 case 'shrine':if(!add(a,'shrine'))return null;st.gold-=10;f.shrineClue=true;a.reputation++;break;
 case 'mercy':if(!f.hard)add(a,'mercy');break;
 case 'hard':if(!f.mercy)add(a,'hard');break;
 case 'deserterMercy':if(add(a,'deserter')){f.secret=true;a.reputation+=2}break;
 case 'deserterArrest':if(add(a,'deserter')){f.key=true;a.reputation--}break;
 case 'altarPure':if(!add(a,'altar'))return null;f.altarPure=true;a.reputation+=2;break;
 case 'altarBreak':if(!add(a,'altar'))return null;f.altarBreak=true;break;
 case 'cultistPeace':if(add(a,'cultistPeace'))a.reputation++;break;
 case 'secretEntry':f.secretUsed=true;travel(a,'keep');break;
 case 'freePrisoner':if(add(a,'prisoner')){a.reputation+=2;st.gold+=15}break;
 case 'burnSupplies':if(!add(a,'supplies'))return null;f.burned=true;break;
 case 'lootSupplies':if(!add(a,'supplies'))return null;st.gold+=30;break;
 case 'endMercy':if(!finish(state,'mercy'))return null;break;
 default:if(e&&e!=='trade')add(a,e);
 }
 if(e){a.journal.push({point:pointId,choice:choiceId,text:choice.text,effect:e});if(a.journal.length>200)a.journal.shift()}
 return result;
}
export function beginAct2Battle(state,E,rng=Math.random){const a=ensureAct2(state.story),node=currentBattle(state);if(!node||state.battle||a.won[node.id])return null;const checkpoint=E.clone(state);let enemies=node.enemies.map((v,i)=>({...v,index:i}));
 if(node.id==='boss'){if(a.flags.altar||a.flags.cultistPeace||a.won.cultist)enemies=enemies.filter(v=>v.index!==3);if(a.flags.conduit)enemies=enemies.filter(v=>v.index!==2);if(a.flags.burned)enemies=enemies.filter(v=>v.index!==1)}
 const b=E.beginBattle(state,rng,{deploy:true,tactics:true,testEnemies:enemies.map(({key,level})=>({key,level}))});if(!b)return null;b.storyNode=node.id;b.storyAct=2;b.storyTraining=false;b.storyEvents={};b.storyCheckpoint=checkpoint;b.arena=node.arena;
 b.units.filter(u=>u.side===1).forEach((u,i)=>{const d=enemies[i];u.name=d.name;if(node.undead?.includes(d.index)){u.undead=true;u.permanentUndead=false}});
 return b;
}
export function finishAct2Battle(state,E){const b=state.battle,node=currentBattle(state);if(!b||!node||b.storyAct!==2||b.storyNode!==node.id||b.phase!=='done'||!b.storyCheckpoint)return null;
 if(b.result!=='victory'){const s=E.clone(b.storyCheckpoint),a=ensureAct2(s.story);a.battleId=null;s.battle=null;s.story.gold=Math.max(0,s.story.gold-10);s.story.lastOutcome={node:node.id,success:false,result:b.result,gold:0,retry:true};a.journal.push({text:'Отряд отступил. Потеряно до 10 золотых; можно подготовиться.'});return s;}
 if(!E.finishBattle(state))return null;const st=state.story,a=ensureAct2(st);a.won[node.id]=true;a.battleId=null;st.gold+=node.gold;st.completed.push({id:'act2-'+node.id,gold:node.gold});st.lastOutcome={node:node.id,success:true,gold:node.gold,result:'victory'};
 a.journal.push({text:'Победа: '+node.title+' · +'+node.gold+' золотых.'});
 if(node.id==='ferry')a.flags.cross=true;if(node.id==='crypt')a.flags.key=true;if(node.id==='scouts'){a.reputation+=2;a.flags.scouts=true}if(node.id==='ambush'||node.id==='patrol')a.reputation++;if(node.id==='boss')finish(state,'battle');return state;
}
export function availableChoices(state,pointId,nodeId){return D[pointId][nodeId].options.filter(o=>condition(state,o.when))}
function blocked(r){return new Set([...REGIONS[r].blocked,...Object.values(POINTS).filter(p=>p.region===r).map(key)])}
export function passable(p,r){return !!REGIONS[r]&&Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=1&&p.x<=18&&p.y>=1&&p.y<=9&&!blocked(r).has(key(p))}
export function pathfind(from,to,r){if(!passable(from,r)||!passable(to,r))return null;const q=[from],seen=new Map([[key(from),null]]);for(let i=0;i<q.length;i++){const p=q[i];if(key(p)===key(to)){const way=[];for(let n=p;seen.get(key(n));n=seen.get(key(n)))way.unshift(n);return way}for(const [x,y] of [[1,0],[-1,0],[0,1],[0,-1]]){const n=pos(p.x+x,p.y+y);if(passable(n,r)&&!seen.has(key(n))){seen.set(key(n),p);q.push(n)}}}return null}
export function approach(from,target,r){return [[1,0],[-1,0],[0,1],[0,-1]].map(([x,y])=>pathfind(from,pos(target.x+x,target.y+y),r)).filter(x=>x!==null).sort((a,b)=>a.length-b.length)[0]??null}

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const px=x=>41+x*56,py=y=>151+y*45, objects=new Set(['bell','willow','shrine','herb','stones','altar','cellar','conduit','north','marshgate','gravegate','returncapital','returnmarsh','returngrave']);
function sprite(file,frame,x,y,size=108,mirror=1){return '<g transform="translate('+x+' '+y+') scale('+mirror+' 1)"><svg x="'+(-size/2)+'" y="'+(-size*212/256)+'" width="'+size+'" height="'+size+'" viewBox="'+frame%4*256+' '+Math.floor(frame/4)*256+' 256 256" pointer-events="none"><image href="./assets/'+esc(file)+'" width="1024" height="'+(file.startsWith('hero-')?768:1024)+'"/></svg></g>'}
const propSlots={bell:7,willow:12,shrine:7,herb:14,stones:7,altar:7,cellar:13,conduit:6,north:10,marshgate:10,gravegate:0,returncapital:10,returnmarsh:10,returngrave:10};
const scenery={capital:[[3,2,1,190],[10,2,6,140],[17,2,0,190]],marsh:[[10,2,9,130],[10,7,12,105]],grave:[[9,1,7,160],[12,1,6,130]],keep:[[9,3,6,130],[9,8,0,175]]};
function atlas(slot,size=110,x=0,y=0){return '<svg x="'+(x-size/2)+'" y="'+(y-size*220/256)+'" width="'+size+'" height="'+size+'" viewBox="'+(slot%4*256)+' '+Math.floor(slot/4)*256+' 256 256" pointer-events="none"><image href="./world/assets/world-atlas.webp" width="1024" height="1024"/></svg>'}
export function mountAct2(panel,{state,E,hero,portrait,family,save,onBattle,onTrade,onCamp,onExit,onRefresh}){
 const st=state.story,r=ensureAct2(st).region,region=REGIONS[r],points=Object.entries(POINTS).filter(([,p])=>p.region===r);let disposed=false,walking=false,raf=0,conversation=null,lastSaid='',mirror=1;
 const commit=fn=>{const prev=E.clone(state);if(fn()===false)return false;if(save())return true;Object.keys(state).forEach(k=>delete state[k]);Object.assign(state,prev);onRefresh();return false};
 panel.innerHTML='<section class="a2-screen"><header class="a2-header"><div><small>АКТ II · ТЕНЬ ЧЁРНОГО ЗВОНА</small><h2>'+esc(region.name)+'</h2></div><nav><button id="a2Journal">Журнал</button><button id="a2Camp">Дружина</button><button id="a2Exit">Меню</button></nav></header><div class="a2-objective"><b>✦ Задача отряда</b><span id="a2Objective"></span><small id="a2Status"></small></div><div class="a2-field"><svg id="a2Map" viewBox="0 0 1160 650" role="img" aria-label="'+esc(region.name)+'"><image href="./assets/'+region.bg+'" width="1160" height="650" preserveAspectRatio="none"/><g id="a2Terrain"></g><g id="a2Route"></g><g id="a2Actors"></g></svg></div><div class="a2-legend"><span>День <b id="a2Day"></b> · <b id="a2Gold"></b> золотых</span><span>Репутация <b id="a2Rep"></b> · улики <b id="a2Clues"></b>/5</span></div><nav id="a2Nearby" class="a2-nearby"></nav><div class="a2-dialogue" id="a2Dialogue" hidden></div></section>';
 const q=id=>panel.querySelector('#'+id),map=q('a2Map'),route=q('a2Route'),actors=q('a2Actors'),dlg=q('a2Dialogue'),notice=q('a2Status'),current=()=>ensureAct2(state.story);
 function info(){const a=current();q('a2Objective').textContent=status(state);q('a2Day').textContent=a.days;q('a2Gold').textContent=state.story.gold;q('a2Rep').textContent=a.reputation;q('a2Clues').textContent=clueCount(a)}
 q('a2Terrain').innerHTML=scenery[r].map(([x,y,slot,size])=>atlas(slot,size,px(x),py(y))).join('');
 function draw(p=current().position,frame=0){actors.innerHTML=points.map(([id,n])=>'<g data-a2-point="'+id+'" tabindex="0" role="button" aria-label="'+esc(n.name)+'" transform="translate('+px(n.x)+' '+py(n.y)+')"><ellipse rx="29" ry="12" fill="#ac873f" opacity=".45" stroke="#ead5a0"/>'+(objects.has(id)?atlas(propSlots[id],id==='gravegate'?120:78):sprite(n.family+'.webp',0,0,0,98))+'<rect x="-75" y="9" width="150" height="22" rx="2" fill="#15231ddd" stroke="#8c7546"/><text text-anchor="middle" y="24" font-size="12" fill="#f6dd9e">'+esc(n.name)+'</text></g>').join('')+sprite(hero.heroId==='sviat'?(walking?'hero-sviat-walk.webp':'hero-sviat-ambient.webp'):hero.heroId==='kisa'?'hero-kisa-ambient.webp':family+'.webp',walking?(hero.heroId==='sviat'||hero.heroId==='kisa'?Math.floor(performance.now()/125)%12:2+Math.floor(performance.now()/125)%4):0,px(p.x),py(p.y),120,mirror);info()}
 function stop(){cancelAnimationFrame(raf);walking=false;route.innerHTML=''}
 function move(path,then){if(path===null||walking||disposed)return false;if(!path.length){then?.();return true}walking=true;let i=0,t0=performance.now(),from={...current().position};route.innerHTML='<polyline points="'+[from,...path].map(p=>px(p.x)+','+py(p.y)).join(' ')+'" stroke="#dfca7c" stroke-width="3" stroke-dasharray="5 7" fill="none"/>';function step(now){if(disposed)return;const to=path[i],f=Math.min(1,(now-t0)/130);mirror=to.x<from.x?-1:to.x>from.x?1:mirror;draw({x:from.x+(to.x-from.x)*f,y:from.y+(to.y-from.y)*f},Math.floor(f*3));if(f>=1){if(!commit(()=>{current().position={...to};return true})){stop();draw();return}from=to;i++;t0=now;if(i===path.length){stop();draw();then?.();return}}raf=requestAnimationFrame(step)}raf=requestAnimationFrame(step);return true}
 function close(){conversation=null;dlg.hidden=true;dlg.innerHTML='';lastSaid=''}
 function interact(id){const n=POINTS[id];if(!n||n.region!==r||walking||conversation||current().ending)return;const p=approach(current().position,n,r);if(p===null){notice.textContent='Путь закрыт препятствием.';return}move(p,()=>{conversation={id,node:'start'};lastSaid='';drawDialogue()})}
 function drawDialogue(){const {id,node}=conversation,n=POINTS[id],d=D[id][node],choices=availableChoices(state,id,node);dlg.hidden=false;dlg.innerHTML='<article><header><b>'+esc(n.name)+'</b><button id="a2Close">×</button></header><div class="a2-pair"><section><img src="./assets/'+esc(n.family)+'-portrait.webp" alt=""><div><b>'+esc(n.name)+'</b><p>'+esc(d.text)+'</p></div></section><section><img src="./assets/'+esc(portrait)+'" alt=""><div><b>'+esc(hero.name)+'</b><p>'+esc(lastSaid||'Что ответить?')+'</p></div></section></div><div class="a2-choices">'+choices.map((c,i)=>'<button data-a2-choice="'+c.id+'">'+(i+1)+'. '+esc(c.text)+'</button>').join('')+'</div></article>';q('a2Close').onclick=close;dlg.querySelectorAll('[data-a2-choice]').forEach(b=>b.onclick=()=>{let result;const oldRegion=current().region;if(!commit(()=>{result=applyAct2Choice(state,E,id,node,b.dataset.a2Choice);return !!result}))return;lastSaid=result.text;info();if(result.effect?.startsWith('battle:')){close();if(!onBattle()){commit(()=>{current().battleId=null;return true});notice.textContent='Не удалось начать бой. Проверь дружину.'}return}if(result.effect==='trade'){close();onTrade(info);return}if(current().region!==oldRegion||current().ending){close();onRefresh();return}if(result.closed){close();return}conversation.node=result.node;drawDialogue()});}
 q('a2Nearby').innerHTML=points.map(([id,n])=>'<button data-a2-near="'+id+'">'+esc(n.name)+'</button>').join('');q('a2Nearby').querySelectorAll('[data-a2-near]').forEach(b=>b.onclick=()=>interact(b.dataset.a2Near));
 map.addEventListener('pointerup',e=>{if(walking||conversation||disposed)return;const n=e.target.closest('[data-a2-point]');if(n){interact(n.dataset.a2Point);return}const p=map.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const f=p.matrixTransform(map.getScreenCTM().inverse());move(pathfind(current().position,pos(Math.round((f.x-41)/56),Math.round((f.y-151)/45)),r))});
 map.addEventListener('keydown',e=>{const n=e.target.closest('[data-a2-point]');if(n&&['Enter',' '].includes(e.key)){e.preventDefault();interact(n.dataset.a2Point)}});
 q('a2Journal').onclick=()=>{if(walking||conversation)return;dlg.hidden=false;dlg.innerHTML='<article><header><b>Журнал Чёрного Звона</b><button id="a2Close">×</button></header><p>'+esc(status(state))+'</p><p>Победы: '+Object.keys(current().won).length+' · Локации: '+current().visited.length+'/4</p><ul>'+current().journal.slice(-30).reverse().map(v=>'<li>'+esc(v.text)+'</li>').join('')+'</ul></article>';q('a2Close').onclick=close};
 q('a2Camp').onclick=()=>{dispose();onCamp()};q('a2Exit').onclick=()=>{dispose();onExit()};function dispose(){disposed=true;stop();close()}
 draw();return {dispose,interact,snapshot:()=>({region:r,position:{...current().position},conversation,walking})}
}

