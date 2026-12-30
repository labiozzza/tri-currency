/* Normis: mechanics independent of browser / art. */
export const SAVE_VERSION=1,TACTICS_VERSION=1;
export const COLS=11, ROWS=7, MAX_LEVEL=6, XP_STEP=100;
export const TREES=[
 {id:'melee',title:'Ближний бой',icon:'⚔',color:'#d49a57',skills:[
 ['Боевые искусства I','Мечник: +5 к ближнему урону, +5% к попаданию.'],
 ['Боевые искусства II','Продвинутый удар: +5 к урону, +5% к попаданию; 2 реакции за раунд: перехват отходящего врага.'],
 ['Боевые искусства III','Мастер клинка: +6 к урону, +5% к попаданию; 3 общие реакции за раунд: перехват или ответный удар после ближней атаки.']]},
 {id:'ranged',title:'Дальний бой',icon:'➶',color:'#73b886',skills:[
 ['Дальнобойное оружие I','Лук по всей карте; после 3 гексов точность −6 п.п./гекс, за укрытиями ниже.'],
 ['Дальнобойное оружие II','Арбалет по всей карте; после 4 гексов −4 п.п./гекс, сильнее выстрел.'],
 ['Дальнобойное оружие III','Мастерский выстрел по всей карте; после 5 гексов −2,5 п.п./гекс.']]},
 {id:'arcane',title:'Магия атаки',icon:'✶',color:'#b09ae7',skills:[
 ['Простые проклятия','Проклятие: −25% урона и −15 п.п. точности; Хрупкость: −5 защиты. Одна цель, 2–4 её хода в зависимости от интеллекта и лидера.'],
 ['Магия стихий','Стихийный снаряд по всей карте; открывает Ослепление и Скованность. Проклятия действуют 2–4 хода в зависимости от интеллекта и лидера.'],
 ['Магия призыва','Иллюзия живого бойца в радиусе 4: копия исчезает после своей первой атаки или первого пробившего попадания, максимум 3 её хода. С Путём убийцы — некромантия. Проклятия массовые, восстановление 3 раунда.']]},
 {id:'defense',title:'Защита',icon:'⬟',color:'#a0c6d7',skills:[
 ['Основы защиты','+8% уклонения, +2 брони; частичный и полный парирующий блок.'],
 ['Искусство боя со щитом','+4 брони. Спереди щит: 9,5% полного и 12% частичного блока от направленных попаданий. Бонусное действие: быстрая защита.'],
 ['Тяжёлые доспехи','+7 брони, +10 HP; −3 скорости (может уменьшить ход); спереди 15% полного и 18% частичного блока от направленных попаданий.']]},
 {id:'assassin',title:'Путь убийцы',icon:'✧',color:'#b97985',skills:[
 ['Подлые атаки','Сбоку ×1.20, сзади сбоку ×1.60, в спину ×2.00.'],
 ['Метательное оружие','Бросок ножа по всей карте (точность резко падает вдали), зависит от ловкости. Бонусное действие: безопасный отход.'],
 ['Отравленное оружие','Успешный удар или бросок отравляет на два хода.']]},
 {id:'support',title:'Защитная магия',icon:'✚',color:'#e6d28f',skills:[
 ['Целебная магия','Лечение одной цели и Благословение: +20% урона, +3 защиты. 3 заряда лечения за бой.'],
 ['Снятие проклятий','Снимает все проклятия и яд с союзника; открывает Покров, Сосредоточение и Порыв. 4 заряда лечения.'],
 ['Благословение','Все благословения становятся массовыми на всю союзную команду, общее восстановление 3 раунда. 5 зарядов лечения; лечение и очищение остаются одиночными.']]}
];
const NAME=['Алёша','Богдан','Варфоломей','Глеб','Добрыня','Елисей','Захар','Илья','Клим','Лев','Мирон','Никита','Олег','Павел','Родион','Свят','Тихон','Устин','Фёдор','Ярослав','Арсений','Борис','Вадим','Григорий','Данила','Емельян','Игнат','Кирилл','Лука','Максим','Назар','Пётр','Роман','Савва','Тимофей','Филипп','Ян','Влас','Демьян','Ипат','Кузьма','Марк','Нестор','Остап','Прохор','Ратмир','Семён','Степан','Тарас','Юрий'];
const SURN=['из Дубравы','Тихий','из Вязов','Ясный','из Ключей','из Речной','Рыжий','Длинный'];
export const TRAITS={wise:['Умный','Опыт ×1,25'],fast:['Быстрый','+4 скорости: раньше ходит и дальше перемещается'],tough:['Выносливый','+10 HP, +3 HP за уровень']};
export const CURSE_DESCRIPTION='−15 процентных пунктов точности и −25% урона на 2–4 собственных хода цели. Длительность зависит от интеллекта и лидера. Снимается Очищением.';
export const ACTIONS={melee:['Удар','⚔'],shot:['Выстрел','➶'],curse:['Проклятие','✶'],fire:['Стихия','✷'],summon:['Иллюзия','◈'],raise:['Призвать скелетов','☠'],reanimate:['Воскресить павших','✵'],throw:['Бросок','✧'],heal:['Лечение','✚'],cleanse:['Очищение','✦'],bless:['Благословение','☀'],ward:['Покров','⬟'],focus:['Сосредоточение','◎'],haste:['Порыв','➤'],frailty:['Хрупкость','◇'],blind:['Ослепление','◉'],slow:['Скованность','⧗'],guard:['Защита','⬟'],quickGuard:['Быстрая защита','◈'],wait:['Подождать','◷'],sweep:['Круговой удар','⟳'],cover:['Прикрытие','⛨'],disengage:['Безопасный отход','↤'],flee:['Бегство','⇤'],end:['Закончить ход','⌛']};

export const GUILD_SPELLS={
 'guild-grace':{name:'Грация света',icon:'✧',affinity:'light',level:1,school:'support',kind:'buff',desc:'Уклонение +10 п.п.',dodge:.10,duration:2,mana:2,cooldown:2},
 'guild-resolve':{name:'Каменная воля',icon:'⬟',affinity:'light',level:2,school:'support',kind:'buff',desc:'Рубящий, колющий и дробящий урон: сопротивление +12 п.п.',physicalResist:.12,duration:2,mana:3,cooldown:2},
 'guild-clarity':{name:'Кристальный разум',icon:'◇',affinity:'light',level:3,school:'support',kind:'buff',desc:'Сопротивление огню, льду и молнии +18 п.п.',magicResist:.18,duration:2,mana:4,cooldown:3},
 'guild-vigor':{name:'Живой щит',icon:'⛨',affinity:'light',level:4,school:'support',kind:'buff',desc:'+1 ответное действие за раунд, до 4; не открывает приёмы без навыка',reactions:1,duration:2,mana:5,cooldown:3},
 'guild-sanctuary':{name:'Светилище',icon:'☀',affinity:'light',level:5,school:'support',kind:'buff',desc:'Любой прямой входящий урон −25%. Не отменяет яд и не воскрешает',incoming:-.25,duration:2,mana:6,cooldown:4},
 'guild-dread':{name:'Ужас',icon:'☠',affinity:'dark',level:1,school:'arcane',kind:'curse',desc:'На 1 ответное действие меньше, минимум 0',reactions:-1,duration:2,mana:2,cooldown:2},
 'guild-silence':{name:'Безмолвие',icon:'◉',affinity:'dark',level:2,school:'arcane',kind:'curse',desc:'Запрещает магические действия на один собственный ход цели',duration:1,mana:3,cooldown:3},
 'guild-wither':{name:'Увядание',icon:'✶',affinity:'dark',level:3,school:'arcane',kind:'curse',desc:'Получаемое обычное лечение −50%',healing:-.5,duration:2,mana:4,cooldown:3},
 'guild-fracture':{name:'Разлом стихий',icon:'ϟ',affinity:'dark',level:4,school:'arcane',kind:'curse',desc:'Сопротивление огню, льду и молнии −15 п.п.',magicResist:-.15,duration:2,mana:5,cooldown:3},
 'guild-torment':{name:'Печать мучений',icon:'✵',affinity:'dark',level:5,school:'arcane',kind:'curse',desc:'Прямой входящий урон +25%',incoming:.25,duration:2,mana:6,cooldown:4}
};
const guildRankForLevel=level=>level<=2?1:level<=4?2:3;
export function guildAffinity(u){if(!u||u.dead||u.undead||u.illusion||u.summoned||u.wild)return null;const s=u.skills||{};if(s.arcane>0&&s.assassin>0&&s.support===0)return 'dark';if(s.support>0&&!s.assassin&&alignment(u)==='white')return 'light';return null}
export function guildEligibility(u,a){const spec=GUILD_SPELLS[a];if(!spec||!u)return {ok:false,reason:'Неизвестное заклинание'};if(u.dead||u.training||u.heroStatus==='tavern'||u.undead||u.illusion||u.summoned||u.wild)return {ok:false,reason:'Боец недоступен'};if(guildAffinity(u)!==spec.affinity)return {ok:false,reason:spec.affinity==='light'?'Только белые маги света без Пути тени':'Только тёмные маги (тайная магия + Путь тени, без Света)'};const rank=u.skills?.[spec.school]||0,required=guildRankForLevel(spec.level);return rank>=required?{ok:true,reason:''}:{ok:false,reason:'Нужна школа '+['','I','II','III'][required]}}
export function guildLearned(u,a){return Array.isArray(u?.guildSpells)&&u.guildSpells.includes(a)}
export function guildCanCast(u,a){return guildLearned(u,a)&&guildEligibility(u,a).ok}
export function learnGuildSpell(u,a){if(!guildEligibility(u,a).ok||guildLearned(u,a))return false;u.guildSpells=Array.isArray(u.guildSpells)?u.guildSpells.filter(k=>!!GUILD_SPELLS[k]):[];u.guildSpells.push(a);return true}
// One shared daily spell-slot pool per fighter; the rank is never additive.
export const SPELL_SLOT_VERSION=1;
export const SPELL_SLOT_POOLS=[[0,0,0,0,0],[2,1,0,0,0],[3,2,1,1,0],[4,3,2,2,1]];
export const SPELL_CIRCLES={heal:1,bless:1,curse:1,frailty:1,ward:2,blind:2,focus:3,haste:3,slow:3,cleanse:3,fire:3,raise:2,summon:5,reanimate:5,...Object.fromEntries(Object.entries(GUILD_SPELLS).map(([k,s])=>[k,s.level]))};
export const spellCircle=a=>SPELL_CIRCLES[a]||0;
export const spellSlotRank=u=>Math.max(0,Math.min(3,Math.max(u?.skills?.arcane||0,u?.skills?.support||0)));
export const spellSlotCap=u=>SPELL_SLOT_POOLS[spellSlotRank(u)].slice();
export function spellSlotSpent(u){return [0,1,2,3,4].map(i=>Math.max(0,Math.min(99,Math.floor(Number(u?.spellSpent?.[i])||0))))}
export function spellSlots(u){const cap=spellSlotCap(u),spent=spellSlotSpent(u);return cap.map((n,i)=>({circle:i+1,max:n,left:Math.max(0,n-spent[i])}))}
export const needsSpellSlot=(u,a)=>!!spellCircle(a)&&!u?.illusion;
export function spellSlotChoice(u,a){if(!needsSpellSlot(u,a))return 0;return spellSlots(u).find(x=>x.circle>=spellCircle(a)&&x.left>0)?.circle||null}
export function spendSpellSlot(u,a){const circle=spellSlotChoice(u,a);if(circle===null)return null;if(circle){u.spellSpent=spellSlotSpent(u);u.spellSpent[circle-1]++;}return circle}
export function restoreSpellSlots(state){for(const u of [...(state.roster||[]),...(state.heroes||[])]){u.spellSpent=[0,0,0,0,0];for(const m of u.boundMinions||[])m.spellSpent=[0,0,0,0,0]}return true}
export function spellDay(state){return state.strategyWorldV1?.day||state.spellRestDay||1}
export function restSpells(state){if(state.battle||state.strategyWorldV1)return false;restoreSpellSlots(state);state.spellRestDay=spellDay(state)+1;return true}
export function migrateSpellSlots(state){for(const u of [...(state.roster||[]),...(state.heroes||[])]){u.spellSpent=spellSlotSpent(u);for(const m of u.boundMinions||[])m.spellSpent=spellSlotSpent(m)}
 // Old in-progress saves had per-battle heal charges and guild timestamps. Preserve
 // the detectable spent casts; previous days and ordinary old casts cannot be recovered.
 for(const u of state.battle?.units||[]){if(Array.isArray(u.spellSpent)){u.spellSpent=spellSlotSpent(u);continue}const original=u.side===0&&!u.summoned?findRosterUnit(state,u.id):null;u.spellSpent=spellSlotSpent(original);if(u.illusion)continue;const usedHeals=Math.max(0,2+(u.skills?.support||0)-(Number.isFinite(u.heals)?u.heals:2+(u.skills?.support||0)));if(!u.undead&&u.skills?.support)for(let i=0;i<usedHeals;i++)spendSpellSlot(u,'heal');for(const a of Object.keys(u.guildReady||{}))if(GUILD_SPELLS[a])spendSpellSlot(u,a)}
 return state}

const GUILD_MAGIC_ACTIONS=new Set(['curse','fire','summon','raise','reanimate','heal','cleanse','bless','ward','focus','haste','frailty','blind','slow',...Object.keys(GUILD_SPELLS)]);

// Each spell owns one flat duration key; old curse/bless saves remain valid.
export const SPELLS={
 bless:{school:'support',rank:1,kind:'buff',desc:'+20% урона, +3 защиты',damage:.20,def:3},
 ward:{school:'support',rank:2,kind:'buff',desc:'+5 защиты',def:5},
 focus:{school:'support',rank:2,kind:'buff',desc:'+12 п.п. точности',hit:.12},
 haste:{school:'support',rank:2,kind:'buff',desc:'+4 скорости (дальность хода сразу, инициатива со следующего раунда)',speed:4},
 curse:{school:'arcane',rank:1,kind:'curse',desc:'−25% урона, −15 п.п. точности',damage:-.25,hit:-.15},
 frailty:{school:'arcane',rank:1,kind:'curse',desc:'−5 защиты (не ниже 0)',def:-5},
 blind:{school:'arcane',rank:2,kind:'curse',desc:'−12 п.п. уклонения (не ниже 0)',dodge:-.12},
 slow:{school:'arcane',rank:2,kind:'curse',desc:'−4 скорости (дальность хода сразу, инициатива со следующего раунда)',speed:-4},
 ...Object.fromEntries(Object.entries(GUILD_SPELLS).map(([key,s])=>[key,{...s,rank:guildRankForLevel(s.level),guild:true}]))
};
for(const [key,s] of Object.entries(GUILD_SPELLS))ACTIONS[key]=[s.name,s.icon];
export const isSpell=a=>!!SPELLS[a];
export const isMassSpell=(a,u)=>!!SPELLS[a]&&!SPELLS[a].guild&&(u?.skills?.[SPELLS[a].school]||0)>=3;
export const spellCooldown=(b,u,a)=>GUILD_SPELLS[a]?Math.max(0,(u.guildReady?.[a]||0)-(b?.round||1)):isMassSpell(a,u)?Math.max(0,(u.spellReady?.[SPELLS[a].school]||0)-(b?.round||1)):0;
export const spellDescription=(a,u,b=null)=>SPELLS[a]?SPELLS[a].desc+' · '+spellDurationInfo(b,u,a).summary+' · '+(isMassSpell(a,u)?(SPELLS[a].kind==='buff'?'Вся команда':'Вся вражеская команда')+', без ограничения дальности; общее восстановление 3 раунда.':'Одна цель, радиус '+(SPELLS[a].kind==='buff'?3:4)+'.'):'';
export const effectModifier=(u,key)=>Object.entries(SPELLS).reduce((sum,[a,s])=>sum+(u?.status?.[a]>0?(s[key]||0):0),0);
export const hasCurse=u=>Object.entries(SPELLS).some(([a,s])=>s.kind==='curse'&&u?.status?.[a]>0)||u?.status?.poison>0;
// Spell effects retain their actual remaining-turn snapshot; no retroactive
// recomputation when a leader is knocked out, replaced, or gains intellect.
export const SPELL_TURN_CAP=4;
export function leaderSpellInfluence(u){const intelligence=stats(u).int;return {intelligence,bonus:intelligence>=14?1:0}}
export function spellDurationInfo(b,u,a=null){if(GUILD_SPELLS[a]){const s=GUILD_SPELLS[a];return {turns:s.duration,summary:s.duration+' собств. ход. цели · круг '+['','I','II','III','IV','V'][s.level]+' · восстановление '+s.cooldown+' раунд.'}}const intelligence=stats(u).int,casterBonus=intelligence>=15?2:intelligence>=12?1:0;
 const leader=b?.leaderId&&b.units?.find(v=>v.id===b.leaderId&&v.id!==u.id&&v.side===u.side&&v.hp>0&&!v.retreated&&!v.unconscious&&!v.summoned&&!v.undead),li=leader?leaderSpellInfluence(leader):null;
 const leaderBonus=li?Math.min(li.bonus,Math.max(0,SPELL_TURN_CAP-2-casterBonus)):0,turns=Math.min(SPELL_TURN_CAP,2+casterBonus+leaderBonus),fmt=n=>Number(n.toFixed(1));
 return {turns,intelligence,casterBonus,leaderId:leader?.id||null,leaderInt:li?.intelligence??null,leaderBonus,cap:SPELL_TURN_CAP,summary:turns+' собств. ход. цели · ИНТ '+fmt(intelligence)+' (+'+casterBonus+')'+(li?' · лидер '+leader.name+' ИНТ '+fmt(li.intelligence)+' (+'+leaderBonus+(li.bonus>leaderBonus?', предел':'')+')':'')};
}
export const spellDuration=(b,u,t,a=null)=>spellDurationInfo(b,u,a).turns+(u.id===t.id?1:0);

export function spellTargets(b,u,a){const spec=SPELLS[a];if(!spec||!b||!u)return [];return living(b).filter(t=>(spec.kind==='buff'?!hostile(u,t):hostile(u,t))&&(!spec.guild||(!t.illusion&&(spec.kind!=='buff'||!t.undead)))&&(isMassSpell(a,u)||dist(u,t)<=(spec.kind==='buff'?3:4)))}
export function usefulSpellTarget(b,u,a,t){return !t.status?.[a]||t.status[a]<spellDuration(b,u,t,a)}
export function spellReady(b,u,a){return !!b&&b.phase==='playing'&&!!u&&u.hp>0&&!u.retreated&&!u.actions&&available(u).includes(a)&&spellSlotChoice(u,a)!==null&&!spellCooldown(b,u,a)&&spellTargets(b,u,a).some(t=>usefulSpellTarget(b,u,a,t))}
export const XP=x=>Math.min(MAX_LEVEL,Math.floor(Math.max(0,x)/XP_STEP));
export const totalSkills=u=>TREES.reduce((n,t)=>n+(u.skills[t.id]||0),0);
export const rnd=(a,b,rng=Math.random)=>a+Math.floor(rng()*(b-a+1));
export const emptySkills=()=>Object.fromEntries(TREES.map(t=>[t.id,0]));
export const clone=o=>JSON.parse(JSON.stringify(o));
export function makeUnit(i=0,rng=Math.random,idPrefix='p'){
 const keys=Object.keys(TRAITS);const a=rnd(0,keys.length-1,rng);let b=rnd(0,keys.length-2,rng);if(b>=a)b++;
 const name=NAME[i%NAME.length]+(i>=NAME.length?' '+SURN[Math.floor(i/NAME.length-1)%SURN.length]:'');
 return {id:idPrefix+'-'+i,name,traits:[keys[a],keys[b]],stats:{hp:rnd(33,43,rng),str:rnd(7,11,rng),dex:rnd(6,12,rng),def:rnd(1,4,rng),int:rnd(6,12,rng)},xp:0,skills:emptySkills(),dead:false,training:null};
}
export function newState(rng=Math.random){
 let roster=Array.from({length:50},(_,i)=>makeUnit(i,rng));
 return {version:SAVE_VERSION,roster,team:roster.slice(0,5).map(u=>u.id),next:50,battle:null,history:[],bonds:{},settings:{sound:true,pace:1}};
}

export const HERO_SCHEMA=1;
export const HERO_DEFS=[
 {heroId:'sviat',name:'Князь Святослав',key:'100100',traits:['tough','fast'],stats:{hp:40,str:11,dex:8,def:3,int:7},lore:'Князь северного гарнизона. После падения ворот собирает новый отряд и привык защищать соратников.'},
 {heroId:'kisa',name:'Киса',key:'001001',traits:['wise','fast'],stats:{hp:38,str:8,dex:10,def:2,int:11},lore:'Странствует между светом и тёмными чарами, не забывая о тех, кого может исцелить.'},
 {heroId:'steroidhead',name:'Стеройхэд',key:'001003',traits:['tough','wise'],stats:{hp:38,str:8,dex:8,def:2,int:11},lore:'Мастер подготовки и поддержки: ослабляет врагов проклятиями, усиливает и лечит союзников.'},
 {heroId:'loki',name:'Локи',key:'001030',traits:['fast','wise'],stats:{hp:36,str:9,dex:11,def:2,int:9},lore:'Бог хитрости и обмана, заключённый в смертное тело. Оружие, скорость и уловки заменяют божественную силу.'},
 {heroId:'perun',name:'Перун',key:'202000',traits:['tough','fast'],stats:{hp:39,str:11,dex:8,def:3,int:10},lore:'Павший славянский бог грома в смертном теле. Сражается оружием и доступной ему стихийной магией.'}
];
export const immortalHero=u=>!!u?.immortal&&HERO_DEFS.some(d=>d.heroId===u.heroId&&u.id==='hero-'+d.heroId);
export const COMMAND_BRANCHES={leadership:{label:'Лидерство',desc:'Завершённый настоящий бой с действиями отряда: 10 опыта, +5 за победу, +1 за выжившего подчинённого (макс. 5).'},tactics:{label:'Тактика',desc:'Подтверждённое добивание противника, результативный перехват/контратака, круговой удар или прикрытие: 2 опыта, макс. 20 за бой.'},medicine:{label:'Медицина',desc:'Реальное восстановление HP союзников: 1 опыт за 5 HP, макс. 20 за бой.'}};
export const COMMAND_PERKS={leadership:{inspire:['Воодушевление','+4 начальной морали живым союзникам, кроме чёрных.'],mentor:['Наставник','+10% заработанного боевого опыта выжившим обычным бойцам, не отступившим.']},tactics:{vanguard:['Авангард','Командир может начать на одну колонку дальше при расстановке.'],intercept:['Перехват','+5 п.п. точности перехватов отряда, в рамках обычного лимита реакций.']},medicine:{healer:['Лекарь','+10% силы лечения командиром, не выше недостающего HP.'],care:['Забота','+5% силы лечения обычных союзников, не выше недостающего HP.']}};
export function chooseCommandPerk(s,id,branch,perk){const u=findRosterUnit(s,id);if(!u||s.battle||u.dead||u.heroStatus==='tavern'||!u.command||!COMMAND_PERKS[branch]?.[perk]||(u.command.xp?.[branch]||0)<COMMAND_TALENT_XP||u.command.perks?.[branch])return false;(u.command.perks??={})[branch]=perk;return true}
const perkActive=(b,branch,perk)=>b?.commandPerks?.[branch]===perk;
const ordinaryBattleUnit=u=>!u.summoned&&!u.undead&&!immortalHero(u);
export const COMMAND_TALENT_XP=30;
const commandDefault=()=>({xp:{leadership:0,tactics:0,medicine:0},perks:{}});
function normalizeCommand(u){if(!u)return;u.command??=commandDefault();u.command.xp??={};u.command.perks??={};for(const k of Object.keys(COMMAND_BRANCHES))if(!Number.isFinite(u.command.xp[k])||u.command.xp[k]<0)u.command.xp[k]=0;return u.command}
export function commandProgress(u,branch){const xp=Math.max(0,Number(u?.command?.xp?.[branch])||0),perk=u?.command?.perks?.[branch]||null,unlocked=xp>=COMMAND_TALENT_XP;return {xp,threshold:COMMAND_TALENT_XP,level:unlocked?1:0,perk,unlocked,available:unlocked&&!perk&&!!u?.command}}
function commandEvent(b,u,event={}){if(!b.leaderId||b.testMode||u.side!==0||u.summoned||u.undead)return;const j=b.commandEvents??={meaningful:0,tactics:0,healed:0};if(event.damage>0||event.heal>0||event.effect||event.special)j.meaningful++;if(event.kill&&!event.knockedOut||event.damage>0&&(event.reaction||event.counter||event.special==='sweep')||event.cover?.damage>0||event.special==='cover')j.tactics++;j.healed+=Math.max(0,event.heal||0)}
// The result screen and committed result use one pure calculation. Test
// battles never award commander experience, and finishBattle clears the
// battle atomically so a completed battle cannot award it twice.
export function commandReward(b){const j=b?.commandEvents;if(!b?.leaderId||b.testMode||b.phase!=='done'||!j?.meaningful)return null;const survivors=b.units.filter(x=>x.side===0&&!x.summoned&&!x.undead&&!x.retreated&&x.hp>0&&x.id!==b.leaderId).length;return {leadership:10+(b.result==='victory'?5:0)+Math.min(5,survivors),tactics:Math.min(20,(j.tactics||0)*2),medicine:Math.min(20,Math.floor((j.healed||0)/5))}}
function matureCommand(s,b){const u=b.leaderId&&findRosterUnit(s,b.leaderId),gain=commandReward(b);if(!u||!gain)return;normalizeCommand(u);for(const k of Object.keys(gain))u.command.xp[k]+=gain[k];return gain}

export function findRosterUnit(s,id){return s.roster.find(u=>u.id===id)||(s.heroes||[]).find(u=>u.id===id)}
export function activeLeader(s){const u=s.leaderId&&findRosterUnit(s,s.leaderId);return u&&!u.dead&&!u.undead&&!u.training&&u.heroStatus!=='tavern'?u:null}
const validFollower=(s,id)=>{const u=s.roster.find(x=>x.id===id);return !!u&&!u.dead&&!u.training};
export function migrateHeroes(s){
 if(!s||!Array.isArray(s.roster))return false;
 if(s.heroSchema===HERO_SCHEMA&&Array.isArray(s.heroes)&&s.squads){normalizeHeroSquads(s);for(const u of s.heroes)normalizeCommand(u);for(const id of new Set([...Object.keys(s.squads),s.leaderId].filter(Boolean)))normalizeCommand(findRosterUnit(s,id));return false;}
 const old=Array.isArray(s.heroes)?s.heroes:[];s.heroes=HERO_DEFS.map(d=>{const before=old.find(x=>x.id==='hero-'+d.heroId&&x.heroId===d.heroId);if(before)return {...before,immortal:true,dead:false,heroStatus:before.heroStatus==='tavern'?'tavern':'available',command:before.command||commandDefault()};return {id:'hero-'+d.heroId,heroId:d.heroId,immortal:true,name:d.name,traits:[...d.traits],stats:{...d.stats},skills:vectorSkills(d.key),xp:totalSkills({skills:vectorSkills(d.key)})*XP_STEP,dead:false,training:null,heroStatus:'available',command:commandDefault()}});
 s.squads??={};s.leaderId??=null;s.heroSchema=HERO_SCHEMA;normalizeHeroSquads(s);for(const u of s.heroes)normalizeCommand(u);for(const id of new Set([...Object.keys(s.squads),s.leaderId].filter(Boolean)))normalizeCommand(findRosterUnit(s,id));
 // Existing battles and their initiative journals must remain unchanged.
 return true
}
function normalizeHeroSquads(s){
 const squads=s.squads,active=activeLeader(s);if(s.leaderId&&!active)s.leaderId=null;
 const owners=new Set(Object.keys(squads).filter(id=>{const u=findRosterUnit(s,id);return u&&!u.dead}));if(active)owners.add(active.id);const used=new Set();
 const entries=[...(active?[active.id]:[]),...Object.keys(squads).filter(id=>id!==active?.id).sort()];
 for(const id of entries){if(!owners.has(id)){delete squads[id];continue}const raw=id===active?.id?s.team:squads[id]?.followers;const followers=[];for(const x of Array.isArray(raw)?raw:[]){if(followers.length>=5||used.has(x)||owners.has(x)||!validFollower(s,x))continue;followers.push(x);used.add(x)}squads[id]={leaderId:id,followers};if(id===active?.id)s.team=followers.slice()}
 if(!active)s.team=[...new Set((s.team||[]).filter(x=>!used.has(x)&&!owners.has(x)&&validFollower(s,x)))].slice(0,5)
}
export function syncSquad(s){const leader=activeLeader(s);if(leader){s.squads??={};s.squads[leader.id]={leaderId:leader.id,followers:[...new Set(s.team.filter(id=>id!==leader.id&&validFollower(s,id)&&!s.squads[id]&&!squadOwner(s,id)))].slice(0,5)};s.team=s.squads[leader.id].followers.slice()}}
export function squadOwner(s,id){for(const [leaderId,sq] of Object.entries(s.squads||{}))if(leaderId!==s.leaderId&&sq.followers?.includes(id))return leaderId;return null}
export function canFollow(s,u){if(!u||immortalHero(u)||u.dead||u.training||s.battle||u.id===s.leaderId||s.squads?.[u.id]||squadOwner(s,u.id))return false;return s.team.includes(u.id)||s.team.length<5}
export function toggleFollower(s,id){const u=findRosterUnit(s,id);if(!canFollow(s,u))return false;if(s.team.includes(id))s.team=s.team.filter(x=>x!==id);else s.team.push(id);syncSquad(s);return true}
export function selectLeader(s,id){
 migrateHeroes(s);if(s.battle)return false;const u=findRosterUnit(s,id);if(!u||u.dead||u.undead||u.training||u.heroStatus==='tavern'||squadOwner(s,id))return false;if(s.leaderId===id){normalizeCommand(u);return true;}
 const previous=activeLeader(s),prior=s.team.slice();if(previous){syncSquad(s);if(prior.includes(id))s.squads[previous.id].followers=s.squads[previous.id].followers.filter(x=>x!==id)}
 const stored=s.squads[id]?.followers||(!previous&&!s.leaderId?prior:[]);s.leaderId=id;normalizeCommand(u);
 s.team=[...new Set(stored.filter(x=>x!==id&&validFollower(s,x)&&!s.squads[x]&&!squadOwner(s,x)))].slice(0,5);syncSquad(s);return true
}
export function recoverHero(s,id,rng=Math.random){migrateHeroes(s);if(s.battle)return false;const u=findRosterUnit(s,id);if(!immortalHero(u)||u.heroStatus!=='tavern')return false;
 u.heroStatus='available';u.dead=false;u.training=null;delete u.unconscious;
 if(!selectLeader(s,id))return false;
 // Refill from free surviving reserve first. Never touch another squad.
 for(const v of s.roster){if(s.team.length>=5)break;if(canFollow(s,v)&&!s.team.includes(v.id))s.team.push(v.id)}
 while(s.team.length<5&&s.roster.filter(x=>!x.dead&&!x.undead).length<50){const v=makeUnit(s.next++,rng);s.roster.push(v);s.team.push(v.id)}
 syncSquad(s);return true
}
// Unique artifacts are a small persistent command inventory, separate from
// professions/skill equipment. The item key is its unique identity, not loot
// copied into a unit's mutable base stat block.
export const ARTIFACT_SCHEMA=1;
export const ARTIFACT_SLOTS={weapon:{label:'Оружие',icon:'⚔'},armor:{label:'Одежда',icon:'⬟'},head:{label:'Голова',icon:'♛'},ring:{label:'Кольцо',icon:'◉'},amulet:{label:'Амулет',icon:'◇'}};
export const ARTIFACT_CAPS={hp:12,str:5,dex:4,def:5,int:6};
export const ARTIFACTS={
 roadBlade:{slot:'weapon',name:'Клинок дозора',bonus:{str:2},starter:true},
 runeRod:{slot:'weapon',name:'Рунный жезл',bonus:{int:2}},
 captainBlade:{slot:'weapon',name:'Клинок дружинника',bonus:{str:3,dex:1}},
 scoutCloak:{slot:'armor',name:'Плащ дозорного',bonus:{def:2,hp:4},starter:true},
 oathMail:{slot:'armor',name:'Кольчуга обета',bonus:{def:3,hp:2}},
 pilgrimMantle:{slot:'armor',name:'Мантия знака',bonus:{def:1,int:2}},
 bronzeCirclet:{slot:'head',name:'Бронзовый обруч',bonus:{int:1,def:1},starter:true},
 dawnDiadem:{slot:'head',name:'Диадема рассвета',bonus:{int:2}},
 sentryHelm:{slot:'head',name:'Шлем хранителя',bonus:{def:2,str:1}},
 trailRing:{slot:'ring',name:'Кольцо разведчика',bonus:{dex:1},starter:true},
 focusRing:{slot:'ring',name:'Кольцо сосредоточения',bonus:{int:2}},
 steadyRing:{slot:'ring',name:'Кольцо верной руки',bonus:{dex:2}},
 oakCharm:{slot:'amulet',name:'Оберег дубравы',bonus:{hp:4},starter:true},
 heartStone:{slot:'amulet',name:'Камень стойкости',bonus:{hp:6,def:1}},
 morningStar:{slot:'amulet',name:'Подвеска утренней звезды',bonus:{hp:3,int:1}}
};
const STARTER_ARTIFACTS=Object.keys(ARTIFACTS).filter(k=>ARTIFACTS[k].starter);
const ALL_ARTIFACTS=Object.keys(ARTIFACTS);
const REWARD_ARTIFACTS=['runeRod','focusRing','dawnDiadem','pilgrimMantle','captainBlade','oathMail','steadyRing','sentryHelm','heartStone','morningStar'];
function validArtifactKit(kit){return Object.fromEntries(Object.entries(kit||{}).filter(([slot,key])=>ARTIFACTS[key]?.slot===slot&&ARTIFACT_SLOTS[slot]))}
export function artifactBonus(u){const sum={hp:0,str:0,dex:0,def:0,int:0};if(u?.undead)return sum;if(u?.illusion){for(const k of Object.keys(sum))sum[k]=Math.max(0,Math.min(ARTIFACT_CAPS[k],Number(u.illusionArtifactBonus?.[k])||0));return sum}for(const key of Object.values(validArtifactKit(u?.artifactKit)))for(const [k,n] of Object.entries(ARTIFACTS[key].bonus))sum[k]+=n;for(const k of Object.keys(sum))sum[k]=Math.min(ARTIFACT_CAPS[k],sum[k]);return sum}
export function migrateArtifacts(s){if(!s||!Array.isArray(s.roster))return false;const old=s.artifactInventory,changed=old?.schema!==ARTIFACT_SCHEMA;
 if(changed)s.artifactInventory={schema:ARTIFACT_SCHEMA,owned:[...STARTER_ARTIFACTS],nextEncounter:1,claimed:[]};
 const bank=s.artifactInventory;bank.owned=[...new Set([...STARTER_ARTIFACTS,...(Array.isArray(bank.owned)?bank.owned:[]).filter(k=>ARTIFACTS[k])])];bank.nextEncounter=Math.max(1,Math.floor(Number(bank.nextEncounter)||1));bank.claimed=[...new Set((Array.isArray(bank.claimed)?bank.claimed:[]).filter(n=>Number.isInteger(n)&&n>0))].slice(0,REWARD_ARTIFACTS.length);bank.nextEncounter=Math.max(bank.nextEncounter,...bank.claimed.map(n=>n+1));const owners=[...s.roster,...(s.heroes||[])].sort((a,b)=>(b.id===s.leaderId?1:0)-(a.id===s.leaderId?1:0));const used=new Set();for(const u of owners){if(!u.artifactKit)continue;if(u.dead&&!immortalHero(u)){delete u.artifactKit;continue}const kit={};for(const [slot,key] of Object.entries(validArtifactKit(u.artifactKit))){if(bank.owned.includes(key)&&!used.has(key)){kit[slot]=key;used.add(key)}}if(Object.keys(kit).length)u.artifactKit=kit;else delete u.artifactKit}
 return changed
}
export function artifactOwner(s,key){return [...(s.roster||[]),...(s.heroes||[])].find(u=>!u.dead&&Object.values(validArtifactKit(u.artifactKit)).includes(key))||null}
export function canManageArtifacts(s,u){return !!(u&&!s.battle&&activeLeader(s)?.id===u.id&&!u.dead&&!u.training&&u.heroStatus!=='tavern')}
export function equipArtifact(s,id,key){const u=findRosterUnit(s,id),item=ARTIFACTS[key];if(!canManageArtifacts(s,u)||!item)return false;migrateArtifacts(s);if(!s.artifactInventory.owned.includes(key))return false;const prev=artifactOwner(s,key);if(prev&&prev.id!==id){delete prev.artifactKit[item.slot];if(!Object.keys(prev.artifactKit).length)delete prev.artifactKit}u.artifactKit??={};u.artifactKit[item.slot]=key;return true}
export function unequipArtifact(s,id,slot){const u=findRosterUnit(s,id);if(!canManageArtifacts(s,u)||!ARTIFACT_SLOTS[slot]||!u.artifactKit?.[slot])return false;delete u.artifactKit[slot];if(!Object.keys(u.artifactKit).length)delete u.artifactKit;return true}
export function artifactCompare(u,key){const item=ARTIFACTS[key];if(!u||!item)return null;const before=stats(u),kit={...(u.artifactKit||{}),[item.slot]:key},after=stats({...u,artifactKit:kit});return {before,after,delta:Object.fromEntries(Object.keys(ARTIFACT_CAPS).map(k=>[k,Number((after[k]-before[k]).toFixed(2))]))}}
export function artifactRewardPreview(s,b=s.battle){const bank=s.artifactInventory;if(!bank||!b?.artifactCampaign||b.testMode||b.phase!=='done'||b.result!=='victory'||!b.leaderId||!b.commandEvents?.meaningful||!Number.isInteger(b.artifactEncounter)||bank.claimed.includes(b.artifactEncounter))return null;return REWARD_ARTIFACTS.find(key=>!bank.owned.includes(key))||null}
function grantArtifactReward(s,b){const key=artifactRewardPreview(s,b);if(!key)return null;s.artifactInventory.owned.push(key);s.artifactInventory.claimed.push(b.artifactEncounter);return key}
export function applyTestArtifacts(s,kit){if(s.battle||!activeLeader(s)||!kit)return false;migrateArtifacts(s);s.artifactInventory.owned=[...ALL_ARTIFACTS];const u=activeLeader(s);delete u.artifactKit;for(const key of Object.values(validArtifactKit(kit)))equipArtifact(s,u.id,key);return true}
export function battleParty(s){const followers=s.team.map(id=>s.roster.find(u=>u.id===id)).filter(u=>u&&!u.dead&&!u.training).slice(0,5),leader=activeLeader(s);return leader?[leader,...followers.filter(u=>u.id!==leader.id)]:followers}

// Later ranks require significantly more battles and are worth protecting.
// At rank 0/1 life is unchanged; rank 6 gains 60 HP from XP instead of 24.
// This applies equally to both sides and leaves skill, armor and flank rules.
export const levelHealthBonus=l=>{const n=Math.max(0,Math.min(MAX_LEVEL,Math.floor(Number(l)||0)));return 4*n+Math.round(1.2*n*(n-1))};
export function stats(u){
 let s=u.skills,b=u.stats,l=XP(u.xp),t=u.traits,gear=artifactBonus(u),dex=b.dex+gear.dex;
 const speed=Math.max(2,dex+(t.includes('fast')?4:0)+(s.assassin||0)-(s.defense>=3?3:0)+effectModifier(u,'speed'));
 let hp=b.hp+gear.hp+levelHealthBonus(l)+(t.includes('tough')?10+l*3:0)+(s.defense>=3?10:0);
 return {hp,str:b.str+gear.str+l*.6,dex:dex+(s.assassin||0),int:b.int+gear.int+l*.7+(t.includes('keen')?2:0),
  def:Math.max(0,b.def+gear.def+([0,2,6,13][s.defense||0])+(t.includes('resolute')?2:0)+effectModifier(u,'def')),speed,move:Math.max(2,Math.min(5,1+Math.floor(speed/4))),
  init:speed,hit:Math.max(.05,Math.min(.96,Math.min(.92,.72+dex*.008+s.melee*.05+(t.includes('precise')?.06:0))+effectModifier(u,'hit'))),
  dodge:Math.max(0,Math.min(.35,.035+dex*.006+(s.defense>=1?.08:0)+(s.assassin||0)*.02+effectModifier(u,'dodge')))};
}
/* Data-driven class graph; no class fields are stored in a save. */
const SCHOOL_ORDER=['melee','ranged','arcane','defense','assassin','support'];
const SCHOOL_LABEL={melee:'Клинок',ranged:'Стрельба',arcane:'Тайная магия',defense:'Защита',assassin:'Тень',support:'Свет'};
const rows=s=>s.split('|').map(x=>x.split(':'));
const SINGLE={
 melee:rows('Мечник:sword|Дуэлянт:duelist|Ветеран меча:veteran'),ranged:rows('Лучник:archer|Арбалетчик:crossbowman|Мастер лука:marksman'),
 arcane:rows('Чародей:mage|Маг стихий:elementalist|Призыватель:summoner'),defense:rows('Ополченец:peasant|Щитоносец:shield|Тяжёлый страж:guardian'),
 assassin:rows('Лазутчик:assassin|Теневой клинок:shadowblade|Охотник ядов:poison-stalker'),support:rows('Целитель:cleric|Боевой жрец:war-priest|Верховный жрец:war-priest')
};
const PAIRS={
 'melee+ranged':rows('Стрелок-мечник:sword|Боевой рейнджер:battle-ranger|Оружейный мастер:battle-ranger'),
 'melee+arcane':rows('Рунный клинок:spellblade|Заклинатель меча:spellblade|Маг клинка:spellblade'),
 'melee+defense':rows('Мечник-охранник:shield|Мечник со щитом:shield|Бастион клинка:guardian'),
 'melee+assassin':rows('Кинжальщик:assassin|Теневой дуэлянт:shadowblade|Мастер теней:poison-stalker'),
 'melee+support':rows('Благословенный клинок:sword|Воин веры:war-priest|Священный меч:paladin'),
 'ranged+arcane':rows('Рунный лучник:archer|Магический лучник:magic-archer|Стихийный стрелок:magic-archer'),
 'ranged+defense':rows('Стрелок-охранник:archer|Щитовой арбалетчик:shield-crossbow|Крепостной стрелок:shield-crossbow'),
 'ranged+assassin':rows('Следопыт:archer|Ловчий теней:marksman|Снайпер ядов:poison-stalker'),
 'ranged+support':rows('Светлый стрелок:archer|Страж святыни:crossbowman|Небесный стрелок:marksman'),
 'arcane+defense':rows('Рунный защитник:mage|Маг щита:ward-knight|Обсидиановый страж:ward-knight'),
 'arcane+assassin':rows('Чародей теней:mage|Проклинатель:shadowblade|Тёмный алхимик:poison-stalker'),
 'arcane+support':rows('Мистик:cleric|Хранитель стихий:elementalist|Архиепископ:war-priest'),
 'defense+assassin':rows('Тихий страж:assassin|Бастион теней:shadowblade|Броненосный убийца:guardian'),
 'defense+support':rows('Храмовый страж:shield|Оруженосец веры:ward-knight|Рыцарь обета:paladin'),
 'assassin+support':rows('Травник:cleric|Сумеречный целитель:poison-stalker|Искупитель теней:war-priest')
};
const TRIADS=Object.fromEntries([
 'melee+ranged+arcane|Боевой арканист|spellblade','melee+ranged+defense|Страж арсенала|guardian','melee+ranged+assassin|Ловчий трёх оружий|shadowblade','melee+ranged+support|Храмовый рейнджер|marksman',
 'melee+arcane+defense|Рунный бастион|ward-knight','melee+arcane+assassin|Ночной арканист|spellblade','melee+arcane+support|Светоносный заклинатель|spellblade','melee+defense+assassin|Теневой бастион|guardian','melee+defense+support|Послушник|war-priest','melee+assassin+support|Клинок искупления|atonement-blade',
 'ranged+arcane+defense|Рунный бастион|ward-knight','ranged+arcane+assassin|Теневой заклинатель|shadow-caster','ranged+arcane+support|Светоносный заклинатель|elementalist','ranged+defense+assassin|Страж арсенала|crossbowman','ranged+defense+support|Храмовый стрелок|temple-shooter','ranged+assassin+support|Полевой алхимик|field-alchemist',
 'arcane+defense+assassin|Рунный пленитель|rune-captor','arcane+defense+support|Хранитель Завета|ward-knight','arcane+assassin+support|Сумеречный пророк|summoner','defense+assassin+support|Сумеречный рыцарь|war-priest'
].map(x=>{const [key,n,f]=x.split('|');return [key,[n,f]]}));
export const CLASS_SCHOOLS=SCHOOL_ORDER,CLASS_SCHOOL_LABELS=SCHOOL_LABEL;
const familyData=(name,family,group,stage,schools)=>({id:name.toLowerCase().replaceAll(' ','-'),name,family,group,stage,schools,route:schools.map(s=>SCHOOL_LABEL[s]).join(' · ')});
export const necroRank=u=>!u?.illusion&&!u?.undead&&u?.skills?.arcane===3?(u.skills.assassin||0):0;
export const NECRO_NAMES=['','Некромант','Повелитель мёртвых','Архинекромант'],NECRO_FAMILIES=['','necromancer','death-lord','arch-necromancer'];
export const NECRO_RANGE=1,NECRO_CAP=3,NECRO_REVIVE_CAP=2,NECRO_RULES_VERSION=2;
export const NECRO_PERSIST=true;
export const retainedMinions=u=>u?.boundMinions??(u?.boundSkeletons||[]).map(x=>({...x,undead:'skeleton'}));
export const necroSkeletonCount=u=>necroRank(u)===1?1:necroRank(u)>=2?3:0;
export const necroLifeText=u=>necroRank(u)>=3?'навсегда, если переживут бой под контролем':'до конца боя или гибели';
export function necroDescription(u,a){const nr=necroRank(u);return a==='raise'?`Призывает ${necroSkeletonCount(u)} ${nr===1?'скелета':'скелетов'} на свободных соседних гексах без трупов · ${necroLifeText(u)}. Нужны все свободные гексы; одна ячейка и одно действие.`:nr>=2?`Воскрешает одного или двух павших обычных бойцов с соседних свободных гексов как нежить · ${necroLifeText(u)}. Герои, нежить, временные призывы и иллюзии исключены. Одна ячейка и одно действие.`:'Воскрешение открывается на второй ступени некромантии.'}
export function necroReserve(state,owner){return (state.roster||[]).filter(v=>v.undead&&v.permanentUndead&&!v.dead&&(!owner||v.necroOwnerId===owner.id))}
function storeUndead(state,v,ownerId){let n=Math.max(0,Math.floor(Number(state.necroNext)||0)),id;do{id='necro-'+n++;}while(findRosterUnit(state,id));state.necroNext=n;const maxHp=Math.max(1,Number(v.maxHp)||stats(v).hp),hp=Math.min(maxHp,Math.max(1,Number(v.hp)||maxHp));const x={id,name:v.name,traits:clone(v.traits||[]),stats:clone(v.stats),skills:clone(v.skills),xp:v.xp||0,dead:false,training:null,undead:v.undead||'skeleton',permanentUndead:true,necroOwnerId:ownerId,hp,maxHp,spellSpent:spellSlotSpent(v),...(v.undead==='warrior'?{originalClass:v.originalClass,originalFamily:v.originalFamily,originalName:v.originalName}:{})};state.roster.push(x);return x;}
// Do not mutate active legacy battles. At their completion match old bound
// entries to their already deployed entities (alive OR dead) before moving
// only unrepresented legacy minions to the ordinary reserve. Idempotent.
export function migrateNecromancy(state,completedBattle=null){if(!state||!Array.isArray(state.roster)||state.battle&&!completedBattle)return [];const out=[];for(const owner of [...state.roster,...(state.heroes||[])]){const old=retainedMinions(owner);if(!old.length){delete owner.boundMinions;delete owner.boundSkeletons;continue}const represented=(completedBattle?.units||[]).filter(v=>v.undead&&v.summoned&&!v.necroSource&&(v.ownerId===owner.id||v.formerOwner===owner.id)).sort((a,b)=>(a.raisedOrder??0)-(b.raisedOrder??0));for(const saved of old){const i=represented.findIndex(v=>v.name===saved.name&&(v.undead||'skeleton')===(saved.undead||'skeleton')&&JSON.stringify(v.stats)===JSON.stringify(saved.stats)&&JSON.stringify(v.skills)===JSON.stringify(saved.skills));if(i>=0){represented.splice(i,1);continue}if(saved.hp>0&&saved.stats&&saved.skills)out.push(storeUndead(state,saved,owner.id));}delete owner.boundMinions;delete owner.boundSkeletons;}return out;}
export function classFor(u){
 const s=u.skills||{},keys=SCHOOL_ORDER.filter(k=>(s[k]||0)>0),n=keys.reduce((x,k)=>x+s[k],0);
 const nr=necroRank(u);if(nr)return familyData(NECRO_NAMES[nr],NECRO_FAMILIES[nr],'pair',nr,keys);
 if(!keys.length)return familyData('Крестьянин','peasant','base',0,[]);
 if(keys.length===1){let k=keys[0],stage=s[k],[name,f]=SINGLE[k][stage-1];return familyData(name,f,'single',stage,keys)}
 if(keys.length===2){let stage=n===2?1:n<=4?2:3,[name,f]=PAIRS[keys.join('+')][stage-1];return familyData(name,f,'pair',stage,keys)}
 if(keys.length===3){let [name,f]=TRIADS[keys.join('+')];if(keys.join('+')==='melee+defense+support'&&s.defense>=3){name='Паладин';f='paladin'}return familyData(name,f,'triad',n-2,keys)}
 if(keys.length===4)return familyData('Многоборец','veteran','multi',n-3,keys);if(keys.length===5)return familyData('Алхимик путей','spellblade','multi',n-4,keys);return familyData('Архонт','ward-knight','multi',1,keys)
}
// Display-only professions: curated rank names express the already learned
// schools. Canonical class IDs, artwork and combat rules remain unchanged.
const PAIR_PROFESSIONS={
 'melee+ranged':['Ветеран рейнджеров','Грандмастер оружия'],
 'melee+arcane':['Мечник-чародей','Верховный маг клинка'],
 'melee+defense':['Щитовой капитан','Великий страж клинка'],
 'melee+assassin':['Клинок ночи','Грандмастер теней'],
 'melee+support':['Рыцарь веры','Маршал священного меча'],
 'ranged+arcane':['Рунный снайпер','Архистрелок стихий'],
 'ranged+defense':['Страж арбалетчиков','Маршал крепостных стрелков'],
 'ranged+assassin':['Ночной снайпер','Мастер ядовитой стрелы'],
 'ranged+support':['Стрелок ордена','Верховный небесный стрелок'],
 'arcane+defense':['Заклинатель оберегов','Верховный страж рун'],
 'arcane+assassin':['Колдун теней','Архиколдун теней'],
 'arcane+support':['Маг-хранитель','Верховный хранитель света'],
 'defense+assassin':['Страж ночи','Мастер скрытой стражи'],
 'defense+support':['Храмовый рыцарь','Верховный рыцарь обета'],
 'assassin+support':['Теневой лекарь','Верховный искупитель теней']
};
const TRIAD_PROFESSIONS={
 'melee+ranged+arcane':['Рунный оруженосец','Маг оружия','Архимастер боевой магии'],
 'melee+ranged+defense':['Капитан арсенала','Командор арсенала','Верховный маршал арсенала'],
 'melee+ranged+assassin':['Следопыт трёх оружий','Охотник вооружённых теней','Грандмастер трёх оружий'],
 'melee+ranged+support':['Храмовый охотник','Командор храмовых рейнджеров','Верховный храмовый рейнджер'],
 'melee+arcane+defense':['Рунный рыцарь','Командор рунного клинка','Архистраж клинка'],
 'melee+arcane+assassin':['Клинок ночных рун','Маг ночного клинка','Верховный ночной арканист'],
 'melee+arcane+support':['Маг священного клинка','Рыцарь светоносных рун','Верховный светоносный клинок'],
 'melee+defense+assassin':['Рыцарь ночной стражи','Командор теневого клинка','Маршал теневого бастиона'],
 'melee+defense+support':['Посвящённый рыцарь','Командор святой стражи','Верховный храмовый рыцарь'],
 'melee+assassin+support':['Рыцарь искупления','Маг искупительного клинка','Верховный клинок искупления'],
 'ranged+arcane+defense':['Рунный стрелок-страж','Командор магических стрелков','Архистраж рунной стрелы'],
 'ranged+arcane+assassin':['Заклинатель ночных стрел','Снайпер тёмных рун','Верховный теневой стрелок'],
 'ranged+arcane+support':['Маг светлой стрелы','Страж сияющих стрел','Архистрелок света'],
 'ranged+defense+assassin':['Страж теневого арсенала','Капитан ловчих теней','Верховный теневой арбалетчик'],
 'ranged+defense+support':['Стрелок храмовой стражи','Капитан храмовых стрелков','Верховный храмовый стрелок'],
 'ranged+assassin+support':['Боевой травник','Алхимик боевых рецептов','Верховный полевой алхимик'],
 'arcane+defense+assassin':['Рунный ловчий','Тёмный страж рун','Верховный рунный пленитель'],
 'arcane+defense+support':['Посвящённый Завета','Маг-защитник Завета','Верховный хранитель Завета'],
 'arcane+assassin+support':['Вестник сумерек','Оракул сумерек','Верховный сумеречный оракул'],
 'defense+assassin+support':['Страж сумерек','Командор сумеречной стражи','Верховный сумеречный рыцарь']
};
const NECRO_SUBROLES={melee:'клинка',ranged:'стрелы',defense:'бастиона',support:'исцеления'};
export function classTitle(u){
 const c=classFor(u),s=u.skills||emptySkills(),n=totalSkills({skills:s}),key=c.schools.join('+'),nr=necroRank(u);
 if(nr){const extras=c.schools.filter(k=>k!=='arcane'&&k!=='assassin');if(!extras.length)return c.name;const role=extras.map(k=>NECRO_SUBROLES[k]).join(' и ');return c.name+' '+role+(extras.length===1&&s[extras[0]]===2?' — мастер':'')}
 if(c.group==='pair')return n===4?PAIR_PROFESSIONS[key][0]:n===6?PAIR_PROFESSIONS[key][1]:c.name;
 if(c.group==='triad'){
  if(c.name==='Паладин')return n<6?'Рыцарь-паладин':'Паладин';
  if(n===3)return c.name;
  if(key==='arcane+assassin+support'){
   if(n===4)return s.support===2?'Сумеречный очиститель':s.arcane===2?'Сумеречный стихийник':'Сумеречный метатель';
   if(n===5&&s.support===3)return 'Сумеречный благословитель';
   if(n===5&&s.assassin===3)return 'Оракул ядов';
   if(n===6&&s.support===3)return 'Верховный оракул света и сумерек';
   if(n===6&&s.assassin===3)return 'Верховный оракул ядов';
  }
  return TRIAD_PROFESSIONS[key][n-4];
 }
 if(c.group==='multi'){
  if(c.schools.length===4)return n===4?'Многоборец':n===5?'Тактик четырёх школ':'Мастер четырёх школ';
  if(c.schools.length===5)return n===5?'Алхимик путей':'Архимастер пяти путей';
 }
 return c.name;
}
export function unitClass(u){return u.illusion?'Иллюзия · '+(u.illusionClass||'Призванный дух'):u.undead==='skeleton'?'Скелет':u.undead==='warrior'?'Нежить · '+(u.originalClass||classTitle(u)):classTitle(u)}
export function family(u){return u.illusion?u.illusionFamily||'summoner':u.undead==='skeleton'?'skeleton':u.undead==='warrior'?u.originalFamily:u.summoned?'summoner':classFor(u).family}
// A shared illustration must not depict an unlearned sword, heavy armor or shield.
// Keep mechanical family/class/alignment untouched. Exact authored vector art
// takes precedence over this presentation fallback.
export function pureMagicProfile(u){if(u?.illusion)return !!u.illusionPureMagic;const s=u?.skills||{};return !u?.heroId&&!u?.undead&&!u?.summoned&&!s.melee&&!s.ranged&&!s.defense&&!s.assassin&&!!(s.arcane||s.support)}
export function sharedFallbackFamily(u){if(u.illusion)return u.illusionVisualFamily||'summoner';if(!pureMagicProfile(u))return family(u);const s=u.skills;if(s.support>=s.arcane&&s.support>0&&alignment(u)==='white')return 'cleric';return s.arcane>=3?'summoner':s.arcane===2?'elementalist':s.arcane===1?'mage':'cleric'}

export const ALIGNMENTS={white:{name:'Белые',icon:'◈',color:'white',desc:'Рыцари и светлые служители. Вдохновляются белыми союзниками; соседство с чёрными снижает дух.'},grey:{name:'Серые',icon:'◇',color:'grey',desc:'Нейтральные воины. Их поддерживают как белые, так и чёрные союзники, но конфликт между ними снижает дух.'},black:{name:'Чёрные',icon:'☠',color:'black',desc:'Некроманты и нежить. Мораль на них не действует.'}};
export function alignment(u){
 if(u?.undead||u?.wild||necroRank(u))return 'black';
 const f=family(u),s=u.skills||{};
 if(!s.assassin&&(['paladin','cleric','war-priest','temple-shooter','ward-knight'].includes(f)||s.support>0&&s.defense>=2))return 'white';
 return 'grey';
}
export const MORALE_RULES={whiteCohesion:20,greyCohesion:10,greyAllied:15,conflict:-25,kill:12,loss:-18,min:-100,max:100,maxDamage:.20,maxHit:.10};
export const BOND_LEVELS=[{min:12,name:'Братья по оружию',bonus:12},{min:7,name:'Друзья',bonus:8},{min:3,name:'Соратники',bonus:4},{min:1,name:'Знакомые',bonus:0},{min:0,name:'Не знакомы',bonus:0}];
export const bondKey=(a,z)=>[typeof a==='string'?a:a.id,typeof z==='string'?z:z.id].sort().join('|');
export const bondLevel=n=>BOND_LEVELS.find(l=>(n||0)>=l.min);
export function friendships(state,u){return Object.entries(state.bonds??{}).filter(([k,n])=>n>0&&k.split('|').includes(u.id)).map(([k,n])=>{const id=k.split('|').find(id=>id!==u.id),friend=findRosterUnit(state,id);return friend?{id,name:friend.name,dead:!!friend.dead,count:n,...bondLevel(n)}:null}).filter(Boolean).map(x=>({...x,rank:bondLevel(x.count).name,name:findRosterUnit(state,x.id).name})).sort((a,z)=>z.count-a.count||a.id.localeCompare(z.id))}
export function campMoraleTeam(team){return team.slice()}
export function matureBonds(state,b){
 const ids=b.units.filter(u=>u.side===0&&!u.summoned&&!u.undead&&!u.retreated&&u.hp>0&&!!findRosterUnit(state,u.id)&&!findRosterUnit(state,u.id).dead).map(u=>u.id).sort();
 state.bonds??={};for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){let k=bondKey(ids[i],ids[j]);state.bonds[k]=(state.bonds[k]??0)+1;}
}
const clampMorale=x=>Math.max(MORALE_RULES.min,Math.min(MORALE_RULES.max,x));
export function moraleProfile(u,b=null,team=null,bonds=null){
 const a=alignment(u),R=MORALE_RULES,group=(team??b?.units??[u]).filter(x=>!x.illusion&&!x.dead&&!x.retreated&&(x.hp===undefined||x.hp>0)&&!x.wild&&(!b||x.side===u.side));
 const counts={white:0,grey:0,black:0};for(const x of group)counts[alignment(x)]++;
 if(!group.some(x=>x.id===u.id)&&!u.wild&&!u.illusion)counts[a]++;
 if(u.illusion)return {alignment:a,score:0,damage:1,hit:0,cohesion:0,momentum:0,counts,causes:['Иллюзия не влияет на мораль']};
 if(a==='black')return {alignment:a,score:0,damage:1,hit:0,cohesion:0,momentum:0,counts,causes:['Не зависит от морали']};
 let cohesion=0,reason='Один в отряде';
 if(counts.white&&counts.black){cohesion=R.conflict;reason='Конфликт светлых и тёмных'}
 else if(a==='white'){if(counts.white>=2){cohesion=R.whiteCohesion;reason='Поддержка белых союзников'}else reason='Нет других белых союзников'}
 else if(counts.white||counts.black){cohesion=R.greyAllied;reason=counts.white?'Поддержка белых союзников':'Поддержка чёрных союзников'}
 else if(counts.grey>=2){cohesion=R.greyCohesion;reason='Согласие серых союзников'}
 const momentum=b?.moraleMomentum?.[u.side]??0,records=b?.bonds??bonds??{},friendBonus=u.summoned||u.undead?0:Math.min(18,group.filter(x=>x.id!==u.id&&!x.summoned&&!x.undead).reduce((sum,x)=>sum+bondLevel(records[bondKey(u,x)]??0).bonus,0)),grief=b?.grief?.[u.id]??0,score=clampMorale(cohesion+momentum+friendBonus+grief),factor=a==='grey'?.5:1;
 return {alignment:a,score,cohesion,momentum,friendBonus,grief,counts,damage:1+score/100*R.maxDamage*factor,hit:score/100*R.maxHit*factor,causes:[reason+(cohesion?' '+(cohesion>0?'+':'')+cohesion:''),...(momentum?['Ход боя '+(momentum>0?'+':'')+momentum]:[]),...(friendBonus?['Дружба +'+friendBonus]:[]),...(grief?['Потеря друга '+grief]:[])]};
}
export function recordMoraleKill(b,attacker,target){
 // Only permanent living fighters count as battle momentum; summoned creatures
 // can affect composition but their temporary existence is not a permanent loss.
 if(target.summoned||target.undead)return;
 b.grief??={};b.moraleDeaths??=[];if(b.moraleDeaths.includes(target.id))return;b.moraleDeaths.push(target.id);
 for(const friend of living(b).filter(x=>x.side===target.side&&x.id!==target.id&&!x.summoned&&!x.undead)){
  const bonus=bondLevel(b.bonds?.[bondKey(friend,target)]??0).bonus;if(bonus&&alignment(friend)!=='black'){b.grief[friend.id]=(b.grief[friend.id]??0)-bonus;addLog(b,friend.name+' скорбит о друге '+target.name+' (−'+bonus+' морали).')}
 }
 b.moraleMomentum??={0:0,1:0};
 if(target.side<=1||b.factions?.some(f=>f.side===target.side)){const side=target.side,old=b.moraleMomentum[side]??0,next=clampMorale(old+MORALE_RULES.loss);b.moraleMomentum[side]=next;if(next!==old)addLog(b,'Мораль отряда '+(side===0?'героев':side===3?'жителей':'противника')+': '+(next-old)+' · потеря '+target.name+'.')}
 if(attacker&&(attacker.side<=1||b.factions?.some(f=>f.side===attacker.side))&&hostile(attacker,target)){const side=attacker.side,old=b.moraleMomentum[side]??0,next=clampMorale(old+MORALE_RULES.kill);b.moraleMomentum[side]=next;if(next!==old)addLog(b,'Мораль отряда '+(side===0?'героев':side===3?'жителей':'противника')+': +'+(next-old)+' · победа '+attacker.name+'.')}
}
// Save-independent exact skill identity. Summoned or undead entities use
// their original special visual routes and never claim a roster-vector pack.
export const VECTOR_SCHOOLS=Object.freeze([...SCHOOL_ORDER]);
export function vectorKey(u){if(u?.illusion)return u.illusionVector&&vectorSkills(u.illusionVector)?u.illusionVector:null;if(u?.undead||u?.summoned||u?.wild||!u?.skills)return null;const v=VECTOR_SCHOOLS.map(k=>u.skills[k]??0);return v.every(n=>Number.isInteger(n)&&n>=0&&n<=3)&&v.reduce((a,b)=>a+b,0)<=6?v.join(''):null}
export function vectorSkills(key){if(typeof key!=='string'||!/^([0-3]){6}$/.test(key))return null;const v=[...key].map(Number);return v.reduce((a,b)=>a+b,0)<=6?Object.fromEntries(VECTOR_SCHOOLS.map((s,i)=>[s,v[i]])):null}
export function vectorIdentity(key){const skills=vectorSkills(key);if(!skills)return null;const u={skills};return {key,skills,title:classTitle(u),classId:classFor(u).id,family:family(u),points:totalSkills(u)}}
export function vectorIdentities(){return classVectors().map(v=>vectorIdentity(vectorKey(v)))}
export const VECTOR_LOOP_ROLES=['ambient','ready','near'];
export const VECTOR_ROLE_MIN={ambient:12,ready:12,near:12,entrance:8,walk:8,attackOverhead:8,attackThrust:8,guard:4,dodge:4,duck:4,parry:4,glanceDodge:4,glanceBlock:4,hit:4,death:4};
// Logical slots remain stable; pages have bounded texture dimensions and
// may be loaded/evicted independently. Legacy single-sheet packs still work.
export function vectorPages(pack){const primary={file:pack?.file,sha256:pack?.sha256,start:0,rows:pack?.rows};const pages=[primary,...(Array.isArray(pack?.pages)?pack.pages:[])];let next=0;for(const p of pages){if(!p||typeof p!=='object'||!/^[a-zA-Z0-9_-]+\.webp$/.test(p.file||'')||!(/^[0-9a-f]{64}$/.test(p.sha256||''))||!Number.isInteger(p.rows)||p.rows<1||p.rows>16||p.start!==next)return [];next+=p.rows*4}if(new Set(pages.map(p=>p.file)).size!==pages.length||!Array.isArray(pack?.frameHashes)||next!==pack.frameHashes.length)return [];return pages}
export function vectorPageSlot(pack,slot){const pages=vectorPages(pack),page=pages.find(p=>slot>=p.start&&slot<p.start+p.rows*4);return page?{...page,index:slot-page.start}:null}
export function vectorPackRole(pack,role){const seq=pack?.sequences?.[role],hashes=pack?.frameHashes;if(!Array.isArray(seq)||!Array.isArray(hashes)||!vectorPages(pack).length||pack.cell!==256||pack.columns!==4||!Array.isArray(pack.anchor)||pack.anchor[0]!==128||pack.anchor[1]!==212||!Array.isArray(pack.sources?.[role])||!pack.sources[role].length||!pack.sources[role].every(h=>/^[0-9a-f]{64}$/.test(h)))return null;const min=VECTOR_ROLE_MIN[role]??8;if(['attackOverhead','attackThrust','shot','throw','cast','dodge','duck','parry','glanceDodge','glanceBlock'].includes(role)){const contact=pack.timing?.[role]?.contactSlot;if(!Number.isInteger(contact)||contact<=0||contact>=seq.length-1)return null}if(seq.length<min||seq.some(i=>!Number.isInteger(i)||i<0||i>=hashes.length||!(/^[0-9a-f]{64}$/.test(hashes[i]||'')))||new Set(seq.map(i=>hashes[i])).size!==seq.length)return null;return seq}
// Maps authored contact keyframe to the existing action timer. Art never
// determines hit resolution or movement. Missing/invalid role returns null.
export function vectorActionSlot(pack,role,elapsed,duration,contactMs){const seq=vectorPackRole(pack,role);if(!seq||!Number.isFinite(elapsed)||duration<=0)return null;const t=Math.max(0,Math.min(duration,elapsed));if(role==='walk')return seq[Math.floor(t/(1000/(pack.fpsByRole?.walk||pack.fps||8)))%seq.length];const marker=pack.timing?.[role]?.contactSlot;if(Number.isInteger(marker)&&contactMs>0&&contactMs<duration){const i=t<contactMs?Math.floor(t/contactMs*marker):marker+Math.floor((t-contactMs)/(duration-contactMs)*(seq.length-marker));return seq[Math.max(0,Math.min(seq.length-1,i))]}return seq[Math.min(seq.length-1,Math.floor(t/duration*seq.length))]}
export function vectorCoverage(registry){let started=0,complete=0,contextComplete=0,loops=0,entrances=0,attackVariants=0,frames=0;let seen=new Set();for(const [key,pack] of Object.entries(registry?.packs||{})){if(!vectorSkills(key)||pack.key!==key||!(/^[0-9a-f]{64}$/.test(pack.sha256||'')))continue;const roles=[],roleSeen=new Set();for(const role of Object.keys(pack.sequences||{})){const seq=vectorPackRole(pack,role);if(!seq)continue;const hashes=seq.map(i=>pack.frameHashes[i]);if(hashes.some(h=>roleSeen.has(h)))continue;hashes.forEach(h=>roleSeen.add(h));roles.push(role)}if(!roles.length)continue;const allHashes=new Set(roles.flatMap(role=>pack.sequences[role].map(i=>pack.frameHashes[i])));if([...allHashes].some(h=>seen.has(h)))continue;allHashes.forEach(h=>seen.add(h));started++;frames+=allHashes.size;loops+=VECTOR_LOOP_ROLES.filter(role=>roles.includes(role)).length;if(VECTOR_LOOP_ROLES.every(role=>roles.includes(role)))contextComplete++;entrances+=Number(roles.includes('entrance'));attackVariants+=['attackOverhead','attackThrust'].filter(role=>roles.includes(role)).length;if(pack.uniqueDesign===true&&Object.keys(VECTOR_ROLE_MIN).every(role=>roles.includes(role))&&(!available({skills:vectorSkills(key)}).includes('shot')||roles.includes('shot'))&&(!available({skills:vectorSkills(key)}).includes('throw')||roles.includes('throw'))&&(!available({skills:vectorSkills(key)}).some(a=>['curse','fire','heal','cleanse','bless','raise','reanimate','summon'].includes(a))||roles.includes('cast')))complete++}return {vectors:756,started,complete,contextComplete,contextLoops:loops,totalContextLoops:2268,entrances,attackVariants,frames}}
export function classVectors(){const result=[];function enumerate(i,v,left){if(i===6){let skills=Object.fromEntries(SCHOOL_ORDER.map((s,j)=>[s,v[j]]));result.push({skills,...classFor({skills})});return}for(let r=0;r<=Math.min(3,left);r++)enumerate(i+1,[...v,r],left-r)}enumerate(0,[],6);return result}
export function classCatalog(){const map=new Map();for(const v of classVectors()){let old=map.get(v.id);if(!old)map.set(v.id,{...v,variants:1,families:[v.family],routes:[v.route],examples:[v.skills],allExamples:[v.skills],alignments:[alignment(v)]});else{old.variants++;old.allExamples.push(v.skills);if(!old.families.includes(v.family))old.families.push(v.family);if(!old.routes.includes(v.route))old.routes.push(v.route);const a=alignment(v);if(!old.alignments.includes(a))old.alignments.push(a);if(old.examples.length<4)old.examples.push(v.skills)}}return [...map.values()].sort((a,b)=>['base','single','pair','triad','multi'].indexOf(a.group)-['base','single','pair','triad','multi'].indexOf(b.group)||a.schools.join('+').localeCompare(b.schools.join('+'))||a.stage-b.stage)}
export function classNext(u){if(u.undead||totalSkills(u)>=6)return [];return SCHOOL_ORDER.filter(k=>u.skills[k]<3).map(k=>{
 const rank=u.skills[k]+1,skills={...u.skills,[k]:rank},next={...u,skills},tree=TREES.find(t=>t.id===k),base=classFor(next);
 const before=available(u),after=available(next),unlocks=after.filter(a=>!before.includes(a)).concat(Object.keys(SPECIALS).filter(a=>!specialUnlock(u,a)&&specialUnlock(next,a))),lost=before.filter(a=>!after.includes(a));
 const statChanges=u.stats&&u.traits?Object.fromEntries(Object.entries(stats(next)).filter(([k,v])=>v!==stats(u)[k]).map(([k,v])=>[k,v-stats(u)[k]])):{};
 return {school:k,rank,skills,...base,displayName:classTitle(next),previousName:classTitle(u),skillName:tree.skills[rank-1][0],skillDescription:tree.skills[rank-1][1],unlocks,lost,statChanges,artChanged:family(u)!==family(next)};
})}
export function appearance(u){
 const s=u.skills,f=family(u),wear=[];
 if(s.melee)wear.push({slot:'blade',id:s.melee-1,tier:s.melee});
 if(s.ranged)wear.push({slot:'bow',id:s.ranged===1?6:7,tier:s.ranged});
 if(s.ranged>=3)wear.push({slot:'mark',id:14,tier:s.ranged});
 if(s.arcane)wear.push({slot:'arcane',id:7+s.arcane,tier:s.arcane});
 if(s.defense)wear.push({slot:'armor',id:s.defense===1?14:s.defense===2?4:15,tier:s.defense});
 if(s.defense>=3)wear.push({slot:'shield',id:5,tier:3});
 if(s.assassin)wear.push({slot:'assassin',id:s.assassin===1?11:s.assassin===2?12:11,tier:s.assassin});
 if(s.assassin>=3)wear.push({slot:'venom',id:11,tier:3});
 if(s.support)wear.push({slot:'support',id:s.support===1?8:s.support===2?13:13,tier:s.support});
 if(s.support>=3&&!pureMagicProfile(u))wear.push({slot:'holy',id:5,tier:3});
 return {family:f,wear,tier:totalSkills(u)};
}
export function awardXP(u,amount){
 if(u.undead)return 0;const before=u.xp;u.xp=Math.min(600,before+Math.round(amount*(u.traits.includes('wise')?1.25:1)));
 return u.xp-before;
}
export function learn(u,id){
 if(u.dead||u.undead||!TREES.some(t=>t.id===id)||totalSkills(u)>=6||totalSkills(u)>=XP(u.xp)||u.skills[id]>=3)return false;
 u.skills[id]++;return true;
}
export function canTrain(u){return !u.dead&&!u.undead&&u.xp<600&&!u.training}
export function train(u,now=Date.now(),seconds=120){if(!canTrain(u))return false;u.training={started:now,ends:now+seconds*1000};return true;}
export function collectTraining(u,now=Date.now()){
 if(u.training&&now>=u.training.ends){u.training=null;return awardXP(u,100)}return 0;
}
export function settleTraining(state,now=Date.now()){let xp=0;for(const u of [...state.roster,...(state.heroes||[])])if(!u.dead)xp+=collectTraining(u,now);return xp}
export const at=(q,r)=>({q,r});
export const key=p=>p.q+','+p.r;
export const same=(a,b)=>a.q===b.q&&a.r===b.r;
export const offset=(q,r)=>({c:q+((r-(r&1))/2),r});
export const axial=(c,r)=>({q:c-((r-(r&1))/2),r});
const THREE_PETAL='three-petal-v1',PETAL_CENTER={q:4,r:6},PETAL_CENTERS={0:{q:4,r:3},1:{q:7,r:6},3:{q:1,r:9}};
export const THREE_PETAL_LAYOUT=THREE_PETAL;
const baseCells=Array.from({length:ROWS},(_,r)=>Array.from({length:COLS},(_,c)=>axial(c,r))).flat();
const petalCells=Array.from({length:13},(_,r)=>Array.from({length:15},(_,i)=>({q:i-4,r}))).flat().filter(p=>Object.values(PETAL_CENTERS).some(c=>dist(p,c)<=3)),petalKeys=new Set(petalCells.map(key));
export const battleCells=b=>b?.layout===THREE_PETAL?petalCells:baseCells;
export const valid=(p,b=null)=>{if(!p||!Number.isInteger(p.q)||!Number.isInteger(p.r))return false;if(b?.layout===THREE_PETAL)return petalKeys.has(key(p));let c=offset(p.q,p.r).c;return p.r>=0&&p.r<ROWS&&c>=0&&c<COLS}
export function factionZone(b,p){if(b?.layout!==THREE_PETAL||!valid(p,b)||dist(p,PETAL_CENTER)<=1)return null;const v=Object.entries(PETAL_CENTERS).map(([id,c])=>({id:Number(id),d:dist(p,c)})).sort((a,z)=>a.d-z.d);return v[0].d<=2&&v[0].d<v[1].d?v[0].id:null}
export function factionExit(b,p,side){if(b?.layout!==THREE_PETAL)return offset(p.q,p.r).c===(side===0?0:COLS-1);if(!valid(p,b)||!PETAL_CENTERS[side])return false;const d=dist(p,PETAL_CENTERS[side]);return d<=3&&dist(p,PETAL_CENTER)>=5&&Object.entries(PETAL_CENTERS).every(([k,c])=>Number(k)===side||d<dist(p,c))&&DIR.some((_,i)=>!valid(moveDir(p,i),b))}
export function fleeDirection(b,u){if(b?.layout!==THREE_PETAL)return u.side===0?3:0;const out=DIR.map((_,i)=>i).filter(i=>!valid(moveDir(u,i),b)).sort((a,z)=>dist(moveDir(u,z),PETAL_CENTER)-dist(moveDir(u,a),PETAL_CENTER));return out[0]??(u.side===0?3:0);}
export const factionCenter=(side)=>PETAL_CENTERS[side]||PETAL_CENTER;
export function factionRescued(b,side=3){return (b?.units||[]).filter(u=>u.side===side&&!u.summoned&&u.hp>0).length;}
export const DIR=[{q:1,r:0},{q:0,r:1},{q:-1,r:1},{q:-1,r:0},{q:0,r:-1},{q:1,r:-1}];
export const moveDir=(p,d)=>at(p.q+DIR[d].q,p.r+DIR[d].r);
export const distance=(a,b)=>dist(a,b);
export function dist(a,b){let q=a.q-b.q,r=a.r-b.r;return Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r))}
export function angleDirection(from,to){
 let dx=to.q-from.q+(to.r-from.r)*.5,dy=(to.r-from.r)*Math.sqrt(3)*.5;
 const a=Math.atan2(dy,dx);return (Math.round(a/(Math.PI/3))+6)%6;
}
export function flank(attacker,target){
 const d=angleDirection(target,attacker),diff=Math.min((d-target.facing+6)%6,(target.facing-d+6)%6),ass=!attacker.illusion&&attacker.skills.assassin>=1;
 return diff===0?{name:'спереди',mult:1}:diff===1?{name:'сбоку',mult:ass?1.2:1.1}:diff===2?{name:'сзади сбоку',mult:ass?1.6:1.3}:{name:'в спину',mult:ass?2:1.5}
}
export function battleUnit(u,side,p){
 const v=clone(u);Object.assign(v,p,{side,facing:side===0?0:3,hp:stats(u).hp,maxHp:stats(u).hp,status:{},spellSpent:spellSlotSpent(u),moved:false,summoned:false,defending:false,quickGuard:false,actions:0,bonusUsed:false,reactionSpent:0,guildReady:{}});
 if(u.permanentUndead&&u.undead){v.maxHp=Math.max(1,Number(u.maxHp)||v.maxHp);v.hp=Math.max(1,Math.min(v.maxHp,Number(u.hp)||v.maxHp));v.heals=0;delete v.ownerId;delete v.battleOnly;}
 return v;
}
function enemyFor(u,i,rng){
 const e=makeUnit(i,rng,'e');e.name=['Северный наёмник','Бродячий клинок','Степной стрелок','Тёмный послушник','Лесной охотник'][i%5];
 e.xp=XP(u.xp)*100;const n=totalSkills(u);
 const plans=[['melee','defense','melee','defense','defense','melee'],['ranged','assassin','ranged','assassin','ranged','assassin'],['arcane','support','arcane','support','arcane','support'],['melee','assassin','defense','melee','assassin','defense'],['support','defense','support','ranged','defense','support'],['arcane','assassin','arcane','arcane','assassin','assassin']];
 const plan=plans[(i+rnd(0,n>=4?5:4,rng))%(n>=4?plans.length:5)];
 for(let j=0;j<n;j++)e.skills[plan[j]]++;
 return e;
}
export function beginBattle(state,rng=Math.random,options={}){
 migrateArtifacts(state);migrateNecromancy(state);let selected=battleParty(state);
 if(!selected.length)return null;
 const custom=options.testEnemies;if(custom!==undefined&&(!Array.isArray(custom)||custom.length<1||custom.length>5||custom.some(x=>!vectorSkills(x?.key)||!Number.isInteger(x.level)||x.level<totalSkills({skills:vectorSkills(x.key)})||x.level>MAX_LEVEL)))return null;
 const units=[];
 selected.forEach((u,i)=>{
  let row=Math.floor((ROWS-selected.length)/2)+i;
  units.push(battleUnit(u.id===state.leaderId?u:{...u,artifactKit:undefined},0,axial(i%2,row)));if(!custom)units.push(battleUnit(enemyFor(u,i,rng),1,axial(COLS-1-i%2,row)));
 });
 if(custom)custom.forEach((x,i)=>{const e=makeUnit(i,rng,'test-e');e.skills=vectorSkills(x.key);e.xp=x.level*XP_STEP;e.name=classTitle(e)+' '+(i+1);units.push(battleUnit(e,1,axial(COLS-1-i%2,Math.floor((ROWS-custom.length)/2)+i)))});
 const b={units,...(activeLeader(state)?{leaderId:state.leaderId}:{}),...(!custom&&activeLeader(state)?{artifactCampaign:true,artifactEncounter:state.artifactInventory.nextEncounter++}:{}),arena:rng()<.5?'arena':'arena-forest',cover:[axial(4,1),axial(6,4)],round:1,turns:[],cursor:0,phase:'playing',log:['Войска заняли позиции. Выберите гекс или действие.'],nextSummon:0,result:null};

 if(options.deploy||options.tactics)b.tacticsVersion=TACTICS_VERSION;if(b.leaderId)b.commandPerks={...(activeLeader(state)?.command?.perks||{})};b.moraleMomentum={0:perkActive(b,'leadership','inspire')?4:0,1:0};b.bonds=Object.fromEntries(Object.entries(state.bonds??{}).filter(([k])=>k.split('|').every(id=>selected.some(u=>u.id===id))));b.grief={};b.moraleDeaths=[];orderRound(b);if(options.deploy){b.phase='deploy';b.deploySelected=selected[0]?.id;b.log=[perkActive(b,'tactics','vanguard')?'Расставьте отряд в трёх левых колонках; командир может занять четвёртую.':'Расставьте отряд в трёх левых колонках.'];}state.battle=b;return b;
}
// Multi-faction layout, persisted battle data, legacy two-team beginBattle unchanged.
export function beginFactionBattle(state,rng=Math.random,{layout=THREE_PETAL,factions=[],deploy=true,objective=null,protectFaction=null}={}){
 if(layout!==THREE_PETAL||!Array.isArray(factions)||factions.length<2||new Set(factions.map(f=>f.side)).size!==factions.length||!factions.some(f=>f.side===0&&f.controller==='player'))return null;
 const units=[],occupiedCells=new Set(),ids=new Set(),probe={layout};
 for(const f of factions){if(!Number.isInteger(f.side)||f.side===2||!Number.isInteger(f.alliance)||!['player','ai'].includes(f.controller)||!Array.isArray(f.units)||!Array.isArray(f.positions)||f.units.length!==f.positions.length)return null;
  for(let i=0;i<f.units.length;i++){const u=f.units[i],p=f.positions[i];if(!u?.id||ids.has(u.id)||!valid(p,probe)||occupiedCells.has(key(p)))return null;ids.add(u.id);occupiedCells.add(key(p));const v=battleUnit(u,f.side,p);v.factionRole=f.role||null;v.alliance=f.alliance;v.facing=angleDirection(v,PETAL_CENTER);units.push(v);}
 }
 if(!units.some(u=>u.side===0)||!units.some(u=>hostile(units.find(u=>u.side===0),u)))return null;
 const b={layout,factions:factions.map(({side,alliance,controller,role})=>({side,alliance,controller,role})),factionObjective:objective,protectFaction,units,leaderId:units.find(u=>u.side===0&&u.id===state.leaderId)?.id,arena:'arena',cover:[],round:1,turns:[],cursor:0,phase:'playing',log:['Три стороны заняли свои участки поля.'],nextSummon:0,result:null,tacticsVersion:TACTICS_VERSION,commandPerks:{...(activeLeader(state)?.command?.perks||{})},moraleMomentum:Object.fromEntries(factions.map(f=>[f.side,0])),bonds:{},grief:{},moraleDeaths:[]};
 orderRound(b);if(deploy){b.phase='deploy';b.deploySelected=units.find(u=>u.side===0)?.id;b.log=['Расставьте героя на своей части поля.']};state.battle=b;return b;
}
// Transaction-local random stream. Replaying an interrupted uncommitted animation
// produces the same rolls; commit advances the saved stream together with damage.
export function battleRandom(b){
 let seed=b.rngState;
 if(!Number.isInteger(seed)){seed=2166136261;for(const c of JSON.stringify(b.units.map(u=>[u.id,u.stats,u.skills,u.hp])))seed=Math.imul(seed^c.charCodeAt(0),16777619)>>>0}
 return {next(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296},commit(){b.rngState=seed}}
}
export const living=b=>b.units.filter(u=>u.hp>0&&!u.retreated);
export const hostile=(u,t)=>u.id!==t.id&&(u.wild||t.wild||(u.alliance??u.side)!==(t.alliance??t.side));
export const ACTION_ECONOMY_VERSION=1;
export const reactionCap=u=>u?.illusion?0:Math.max(0,Math.min(4,Math.max(1,Math.min(3,u?.skills?.melee||0))+effectModifier(u,'reactions')));
export const reactionsLeft=u=>Math.max(0,reactionCap(u)-Math.max(0,u.reactionSpent??(Number(!!u.reactionUsed)+Number(!!u.counterUsed))));
export function migrateActionEconomy(b){
 if(!b||b.actionEconomyVersion===1)return false;
 for(const u of b.units||[]){u.reactionSpent=Math.min(reactionCap(u),Number(!!u.reactionUsed)+Number(!!u.counterUsed));u.bonusUsed=false;u.quickGuard=false;}
 if(b.pendingMove&&!b.pendingMove.reacted)b.pendingMove.reacted=b.units.filter(u=>u.reactionUsed).map(u=>u.id);
 if(b.pendingAfterPrimary&&b.units.find(u=>u.id===b.pendingAfterPrimary.target)?.counterUsed)b.pendingAfterPrimary.counterCommitted=true;
 if(b.pendingGuard)b.pendingGuard.legacyEnd=true;
 b.actionEconomyVersion=1;return true;
}
export function orderRound(b){
 b.actionEconomyVersion=1;delete b.awaitingBonus;
 b.turns=living(b).sort((a,z)=>stats(z).init-stats(a).init||a.side-z.side||a.id.localeCompare(z.id)).map(u=>u.id);b.cursor=0;b.waitPhase=false;b.waitQueue=[];
 for(const u of b.units){u.moved=false;u.actions=0;u.reactionUsed=false;u.counterUsed=false;u.reactionSpent=0;u.bonusUsed=false;u.waited=false;delete u.sweepTargets;} 
 }
export const current=b=>b.units.find(u=>u.id===b.turns[b.cursor]);
export function canWait(b,u){if(!Array.isArray(b?.turns))return false;u??=current(b);return !!(b?.phase==='playing'&&u&&u===current(b)&&u.hp>0&&!u.moved&&!u.actions&&!u.bonusUsed&&!u.waited&&!b.waitPhase)}
export function waitTurn(b,u=current(b)){
 if(!canWait(b,u))return false;
 u.waited=true;(b.waitQueue??=[]).push(u.id);addLog(b,u.name+' ждёт конца раунда.');advanceTurn(b);return true;
}
function advanceTurn(b){
 if(markResult(b))return;
 for(;;){
  b.cursor++;
  if(b.cursor>=b.turns.length){
   const queue=(b.waitQueue??[]).slice().reverse().filter(id=>b.units.some(u=>u.id===id&&u.hp>0&&!u.retreated));
   if(!b.waitPhase&&queue.length){b.waitPhase=true;b.waitQueue=[];b.turns.push(...queue);addLog(b,'Началась фаза ожидания: выждавшие действуют в обратном порядке.')}
   else {b.round++;if(b.round>60){b.phase='done';b.result='draw';addLog(b,'Войска разошлись после 60 раундов. Ничья.');return}orderRound(b)}
  }
  const next=current(b);if(next?.hp>0&&!next.retreated){next.defending=false;next.quickGuard=false;delete next.coverTarget;return}
 }
}

export function terrainBlocked(b,p){return (b?.cover||[]).some(c=>same(c,p))}
export function occupied(b,p,except){return terrainBlocked(b,p)||living(b).some(u=>u.id!==except&&same(p,u))}
export function paths(b,u,max=stats(u).move){
 let start={q:u.q,r:u.r};let map=new Map([[key(start),[]]]),queue=[start];
 while(queue.length){const p=queue.shift(),path=map.get(key(p));if(path.length>=max)continue;for(let d=0;d<6;d++){const n=moveDir(p,d);if(!valid(n,b)||occupied(b,n,u.id)||map.has(key(n)))continue;map.set(key(n),[...path,n]);queue.push(n)}}
 return map;
}
export function available(u,{ignoreSlots=false}={}){
 if(u.illusion)return [u.illusionAttack||'melee','guard','end'];const s=u.skills,a=['melee'];
 if(s.ranged)a.push('shot');if(s.arcane>=2)a.push('fire');if(necroRank(u)){a.push('raise');if(necroRank(u)>=2)a.push('reanimate')}else if(!u.undead&&s.arcane>=3&&!u.status?.summoned)a.push('summon');
 if(s.assassin>=2)a.push('throw');if(!u.undead&&s.support)a.push('heal');if(s.support>=2)a.push('cleanse');for(const [spell,spec] of Object.entries(SPELLS))if((spec.guild?guildCanCast(u,spell):s[spec.school]>=spec.rank)&&(!u.wild||spec.kind==='curse'))a.push(spell);a.push('guard','end');const unlocked=u.status?.['guild-silence']>0?a.filter(k=>!GUILD_MAGIC_ACTIONS.has(k)):a;return ignoreSlots?unlocked:unlocked.filter(k=>spellSlotChoice(u,k)!==null);
}
export const LONG_RANGE=['shot','fire','throw'];
export const range=(a,u)=>isSpell(a)?(isMassSpell(a,u)?COLS+ROWS:SPELLS[a].kind==='buff'?3:4):({melee:1,shot:COLS+ROWS,curse:4,fire:COLS+ROWS,heal:3,cleanse:3,bless:3,throw:COLS+ROWS,summon:ILLUSION_RANGE,raise:NECRO_RANGE,reanimate:NECRO_RANGE}[a]||0);
function cubeRound(q,r){let x=Math.round(q),z=Math.round(r),y=Math.round(-q-r);let dx=Math.abs(x-q),dz=Math.abs(z-r),dy=Math.abs(y+q+r);if(dx>dy&&dx>dz)x=-y-z;else if(dz>dy)z=-x-y;return {q:x,r:z}}
export function lineCells(u,t,b=null){const d=dist(u,t);if(d<2)return [];const cells=new Map();for(let i=1;i<d;i++){let f=i/d;for(let off of [-.000001,.000001]){let p=cubeRound(u.q+(t.q-u.q)*f+off,u.r+(t.r-u.r)*f+off);if(valid(p,b)&&!same(p,u)&&!same(p,t))cells.set(key(p),p)}}return [...cells.values()]}
export function shotProfile(b,u,a,t){const distance=dist(u,t),cells=LONG_RANGE.includes(a)?lineCells(u,t,b):[],terrain=cells.filter(p=>terrainBlocked(b,p)).length,units=cells.filter(p=>(b?.units||[]).some(v=>v.hp>0&&!v.retreated&&v.id!==u.id&&v.id!==t.id&&same(v,p))).length;
 const n=u.skills.ranged||0,ass=u.skills.assassin||0,arc=u.skills.arcane||0;
 const falloff=a==='shot'?[0,.06,.04,.025][n]||.06:a==='throw'?(ass>=3?.07:.09):a==='fire'?(arc>=3?.025:.04):0,ideal=a==='shot'?2+n:a==='throw'?3:4;
 const distancePenalty=LONG_RANGE.includes(a)?Math.max(0,distance-ideal)*falloff:0,coverPenalty=a==='shot'?Math.min(.45,terrain*.17+units*.10):a==='throw'?Math.min(.45,terrain*.20+units*.12):a==='fire'?Math.min(.35,terrain*.12+units*.05):0;
 return {distance,cells,terrain,units,distancePenalty,coverPenalty,closeShotMultiplier:a==='shot'&&distance===1?.20:1};}
const FRIEND=['heal','cleanse'];
// An enemy in melee reach pins a bow/crossbow shooter. Corpses, allies and retreating units do not engage.
export function shotEngaged(b,u){return !!(b&&u&&living(b).some(v=>hostile(u,v)&&dist(u,v)===1));}
export function distantShotBlocked(b,u,t){return !!(t&&dist(u,t)>1&&shotEngaged(b,u));}
export function canTarget(b,u,a,t){
 if(b?.phase==='deploy'||!u||!t||t.hp<=0||u.hp<=0||u.retreated||t.retreated||u.actions||!available(u).includes(a))return false;
 if(a==='summon')return illusionEligible(b,u,t);if(['raise','reanimate'].includes(a))return false;
 if(isSpell(a))return spellReady(b,u,a)&&spellTargets(b,u,a).some(x=>x.id===t.id)&&(isMassSpell(a,u)||usefulSpellTarget(b,u,a,t));
 if(FRIEND.includes(a)){if(hostile(u,t))return false;if(a==='heal'&&(u.undead||t.undead||t.illusion||t.hp>=t.maxHp))return false;if(a==='cleanse'&&!hasCurse(t))return false}
 else if(!hostile(u,t))return false;
 if(a==='shot'&&distantShotBlocked(b,u,t))return false;
 return dist(u,t)<=range(a,u);
}
export function opportunityDefenders(b,u,from,to){
 if(!u||u.hp<=0||u.retreated||u.disengaging||dist(from,to)!==1)return [];
 return living(b).filter(d=>hostile(d,u)&&d.skills.melee>=2&&reactionsLeft(d)>0&&dist(d,from)===1&&dist(d,to)>1).sort((a,z)=>stats(z).init-stats(a).init||a.id.localeCompare(z.id))
}
export function opportunityRisk(b,u,path){let from=u,used=new Map(),expected=0,defenders=[];for(const to of path){for(const d of opportunityDefenders(b,u,from,to)){const n=used.get(d.id)||0;if(n>=reactionsLeft(d))continue;used.set(d.id,n+1);defenders.push(d.id);expected+=predict(d,'melee',{...u,...from},b,{reaction:true}).expectedDamage}from=to}return {count:defenders.length,expected,defenders}}
export function validPath(b,u,path){if(b?.phase==='deploy'||u.moved||!u.hp||u.retreated||!path?.length||path.length>stats(u).move)return false;let prev=u;for(const p of path){if(!valid(p,b)||occupied(b,p,u.id)||dist(prev,p)!==1)return false;prev=p}return true}
export function resolveOpportunity(b,d,u,to,rng=Math.random){if(!opportunityDefenders(b,u,u,to).includes(d))return null;return resolve(b,d,'melee',u,rng,{reaction:true});}
export function moveStep(b,u,to){if(u.hp<=0||u.retreated||!valid(to,b)||occupied(b,to,u.id)||dist(u,to)!==1)return false;u.facing=angleDirection(u,to);Object.assign(u,to);return true}
export function moveUnit(b,u,path,rng=Math.random,options={}){
 if(!validPath(b,u,path))return false;if(options.disengage&&!beginDisengage(b,u))return false;u.moved=true;
 for(const to of path){for(const d of opportunityDefenders(b,u,u,to)){resolveOpportunity(b,d,u,to,rng);if(u.hp<=0||b.phase==='done'){if(u.hp<=0&&b.phase==='playing'&&b.turns&&current(b)===u)turnEnd(b);delete u.disengaging;return true}}if(!moveStep(b,u,to))break}delete u.disengaging;return true
}
export const DAMAGE_TYPES={slash:'Рубящий',blunt:'Дробящий',pierce:'Колющий',fire:'Огонь',ice:'Лёд',lightning:'Молния',poison:'Яд'};
export function damageType(u,a,b){if(a==='fire')return ['fire','ice','lightning'][((b?.round??1)+u.id.length)%3];if(a==='shot'||a==='throw')return a==='shot'&&family(u)==='peasant'?'blunt':'pierce';return ['peasant','guardian','war-priest'].includes(family(u))?'blunt':'slash'}
export function resistance(u,type){const d=u.skills?.defense||0,arc=u.skills?.arcane||0,s=u.skills?.support||0;let v=0;
 if(type==='poison')return u.undead?1:0;
 if(type==='slash')v=[0,.03,.07,.12][d];
 if(type==='pierce')v=[0,.02,.05,.10][d];
 if(type==='blunt')v=[0,.01,.03,.04][d];
 if(['fire','ice','lightning'].includes(type))v=arc>=2?.08+(arc===3?.04:0):s>=2?.05:0;
 if(u.undead==='skeleton'){if(type==='pierce')v+=.30;if(type==='slash')v+=.10;if(type==='blunt')v-=.22;if(type==='fire')v-=.10;}
 else if(u.undead==='warrior'){if(type==='ice')v+=.12;if(type==='fire')v-=.10;}
 if(['slash','blunt','pierce'].includes(type))v+=effectModifier(u,'physicalResist');if(['fire','ice','lightning'].includes(type))v+=effectModifier(u,'magicResist');return Math.max(-.25,Math.min(.5,v));
}
export function resistanceProfile(u){return Object.fromEntries(Object.keys(DAMAGE_TYPES).map(t=>[t,resistance(u,t)]))}
export const SPECIALS={sweep:{label:'Круговой удар',desc:'Ближний бой III · все соседние враги, 65% обычного урона; расходует действие, восстановление 2 раунда.'},cover:{label:'Прикрытие',desc:'Защита II + Исцеление I · соседний союзник перенаправляет 40% получаемого урона вам до вашего следующего хода; действие, восстановление 3 раунда.'},disengage:{label:'Безопасный отход',desc:'Путь убийцы II · одно перемещение без перехвата; расходует движение и бонусное действие, восстановление 3 раунда.'},quickGuard:{label:'Быстрая защита',desc:'Защита II · бонусное действие: +1,5 защиты, −15% урона и половина бонуса блока до следующего хода; не складывается с полной защитой.'}};
export function specialUnlock(u,a){if(u.illusion)return false;const s=u.skills||{};return a==='sweep'?s.melee>=3:a==='cover'?s.defense>=2&&s.support>=1&&!u.wild:a==='disengage'?s.assassin>=2:a==='quickGuard'?s.defense>=2:false}
export function specialCooldown(b,u,a){return Math.max(0,(u.specialReady?.[a]??0)-(b?.round??1))}
export function specialReady(b,u,a){return b?.phase==='playing'&&u.hp>0&&!u.retreated&&specialUnlock(u,a)&&!specialCooldown(b,u,a)&&(['disengage','quickGuard'].includes(a)?!u.bonusUsed&&(a==='disengage'?!u.moved:!u.defending&&!u.quickGuard):!u.actions)}
function spendSpecial(b,u,a,rounds){u.specialReady??={};u.specialReady[a]=b.round+rounds}
export function sweepTargets(b,u){return living(b).filter(t=>hostile(u,t)&&dist(u,t)===1).sort((a,z)=>angleDirection(u,a)-angleDirection(u,z)||a.id.localeCompare(z.id))}
export function startSweep(b,u){if(!specialReady(b,u,'sweep')||sweepTargets(b,u).length<2)return false;u.actions++;u.sweepTargets=sweepTargets(b,u).map(t=>t.id);spendSpecial(b,u,'sweep',2);addLog(b,u.name+' выполняет круговой удар.');return true}
export function canCover(b,u,t){return !!t&&specialReady(b,u,'cover')&&u.id!==t.id&&!hostile(u,t)&&t.hp>0&&!t.retreated&&dist(u,t)===1}
export function coverAlly(b,u,t){if(!canCover(b,u,t))return false;u.actions++;u.coverTarget=t.id;spendSpecial(b,u,'cover',3);addLog(b,u.name+' прикрывает '+t.name+' до своего следующего хода.');commandEvent(b,u,{special:'cover'});return true}
export function protector(b,t){return (b?.units||[]).filter(u=>u.hp>0&&!u.retreated&&!hostile(u,t)&&u.coverTarget===t.id&&dist(u,t)===1).sort((a,z)=>a.id.localeCompare(z.id))[0]}
export function beginDisengage(b,u){if(!specialReady(b,u,'disengage'))return false;u.disengaging=true;u.bonusUsed=true;spendSpecial(b,u,'disengage',3);addLog(b,u.name+' выходит из зоны удержания без перехвата.');return true}
export function beginQuickGuard(b,u){if(!specialReady(b,u,'quickGuard'))return false;u.bonusUsed=true;u.quickGuard=true;addLog(b,u.name+' принимает быструю защиту.');return true}
export function hasBonusOption(b,u){return specialReady(b,u,'quickGuard')||specialReady(b,u,'disengage')&&Array.from(paths(b,u).values()).some(p=>p.length>0)}
export function deployZone(p,side=0,b=null,u=null){return valid(p,b)&&(b?.layout===THREE_PETAL?factionZone(b,p)===side:side===0?offset(p.q,p.r).c<(u?.id===b?.leaderId&&perkActive(b,'tactics','vanguard')?4:3):offset(p.q,p.r).c>=COLS-3)}
export function deploySelect(b,u){if(b.phase!=='deploy'||!u||u.side!==0||u.hp<=0)return false;b.deploySelected=u.id;return true}
export function deployMove(b,u,p){if(b.phase!=='deploy'||u?.side!==0||u.hp<=0||!deployZone(p,0,b,u)||terrainBlocked(b,p))return false;const t=living(b).find(x=>x.id!==u.id&&same(x,p));if(t&&t.side!==0||t&&!deployZone(u,0,b,t))return false;if(t)Object.assign(t,{q:u.q,r:u.r});Object.assign(u,p);b.deploySelected=u.id;return true}
export function commitDeployment(b){if(b.phase!=='deploy'||living(b).some(u=>u.side===0&&!deployZone(u,0,b,u)))return false;b.phase='playing';delete b.deploySelected;addLog(b,'Расстановка завершена. Бой начался.');orderRound(b);return true}
export const FLEE_RADIUS=2,FLEE_MORALE=-28;
export function fleeReason(b,u,p=u){if(b.phase!=='playing'||u.hp<=0||u.retreated||u.summoned||u.undead||u.wild||u.actions)return 'Бегство недоступно';if(!factionExit(b,p,u.side))return 'Подойдите к своему краю поля';if(living(b).some(t=>hostile(u,t)&&dist(p,t)<=FLEE_RADIUS))return 'Враг на расстоянии 2 гексов или ближе';return ''}
export function canFlee(b,u){return !fleeReason(b,u)}
export function fleeUnit(b,u){if(!canFlee(b,u)||current(b)!==u)return false;u.retreated=true;u.actions++;delete u.coverTarget;delete u.disengaging;const old=b.moraleMomentum?.[u.side]??0;b.moraleMomentum??={};b.moraleMomentum[u.side]=clampMorale(old+FLEE_MORALE);addLog(b,u.name+' покидает поле боя; мораль отряда '+(b.moraleMomentum[u.side]-old)+'.');advanceTurn(b);return true}
export function predict(u,a,t,battle=null,opts={}){
 const s=stats(u),v=stats(t),f=flank(u,t),m=u.skills,b=t.skills,morale=moraleProfile(u,battle);
 const profile=shotProfile(battle,u,a,t),floor=LONG_RANGE.includes(a)?.05:.20;const raw=s.hit+morale.hit+(opts.reaction&&u.side===0&&!u.summoned&&!u.undead&&perkActive(battle,'tactics','intercept')?.05:0)+(a==='shot'?m.ranged*.025:0)+(a==='fire'?.10:0)-profile.distancePenalty-profile.coverPenalty;const aim=Math.max(floor,Math.min(.96,raw))*profile.closeShotMultiplier,hit=Math.max(floor,Math.min(.96,raw-v.dodge))*profile.closeShotMultiplier;
 let base=a==='melee'?s.str+[0,5,10,16][m.melee]:a==='shot'?s.dex*.65+8+5*m.ranged:a==='throw'?s.dex+6:a==='fire'?s.int+12+4*m.arcane:0;
 if(u.illusion)base=Math.min(base*.75,u.illusionDamageCap||34);if(u.status.curse)base*=.75;if(u.status.bless)base*=1.20;base*=morale.damage;
 const mult=['melee','throw','shot'].includes(a)?f.mult:1;
 let defense=(a==='fire'?Math.max(0,Math.max(0,v.def-effectModifier(t,'def'))*.20+effectModifier(t,'def')):v.def)+(t.defending?3:t.quickGuard?1.5:0)+(b.defense>=2&&f.name==='спереди'?3:0);
 const type=damageType(u,a,battle),resist=resistance(t,type);let damage=Math.max(2,Math.round((base*mult-defense)*(1-resist)));
 damage=Math.max(1,Math.round(damage*Math.max(.65,Math.min(1.35,1+effectModifier(t,'incoming')))));if(t.defending||t.quickGuard)damage=Math.max(1,Math.round(damage*(t.defending?.70:.85)));if(t.illusion)damage=1;
 const evadeChance=a==='melee'?1-hit:Math.max(0,aim-hit);
 const physical=['melee','shot','throw'].includes(a),facing=f.name==='спереди'?1:f.name==='сбоку'?.55:f.name==='сзади сбоку'?.18:0;
 const armor=b.defense||0,guard=t.defending?1:t.quickGuard?.5:0;
 const fullBlock=hit*(physical?facing*Math.min(.27,[0,.025,.095,.15][armor]+guard*.10):Math.min(.12,armor*.012+guard*.025));
 const partialBlock=hit*(physical?facing*Math.min(.30,[0,.055,.12,.18][armor]+guard*.06):Math.min(.10,armor*.018+guard*.02));
 const glanceEvade=evadeChance*(a==='melee'?.26:.32);
 const solidHit=Math.max(0,hit-fullBlock-partialBlock),fullEvade=Math.max(0,evadeChance-glanceEvade),aimMiss=Math.max(0,1-hit-evadeChance),damageChance=solidHit+partialBlock+glanceEvade;
 return {hit,aim,evadeChance,damage,type,resistance:resist,protector:protector(battle,t)?.id,flank:f,mult,morale,...profile,solidHit,fullBlock,partialBlock,glanceEvade,fullEvade,aimMiss,damageChance,expectedDamage:damage*(solidHit+partialBlock*.44+glanceEvade*.36)}
}
export function attackOutcome(u,a,t,b,roll,opts={}){const p=predict(u,a,t,b,opts);
 if(roll<p.fullBlock)return 'block';if(roll<p.fullBlock+p.partialBlock)return 'glance-block';if(roll<=p.hit)return 'hit';
 if(roll<=p.hit+p.glanceEvade)return 'glance-evade';if(roll<=p.hit+p.evadeChance)return 'evade';return 'miss'}
export function attackVariant(u,a,t,b){return ((u.id.length+t.id.length+(b?.round||1)+u.q+u.r+1000)%2===0)?'overhead':'thrust'}
export function addLog(b,msg){b.log.push(msg);if(b.log.length>90)b.log.shift();}
export function ownerAlive(b,u){return b.units.some(x=>x.id===u.ownerId&&x.hp>0&&!x.retreated&&!x.undead)}
export function releaseOrphans(b){for(const x of b.units)if(x.undead&&!x.dissolved&&!x.wild&&x.ownerId&&!ownerAlive(b,x)){x.side=2;x.wild=true;x.formerOwner=x.ownerId;delete x.ownerId;if(x.hp>0)addLog(b,x.name+' вышел из-под контроля и атакует всех!');}}
export function markResult(b){releaseOrphans(b);
 if(b.factions?.length){const representative=b.units.find(u=>u.side===0&&!u.summoned),players=b.factionObjective==='protect-villagers'?living(b).some(u=>u.id===b.leaderId&&!u.summoned):living(b).some(u=>u.side===0&&!u.summoned),enemies=representative&&living(b).some(u=>hostile(representative,u)&&(u.wild||!u.summoned)),protectedAlive=b.factionObjective!=='protect-villagers'||factionRescued(b,b.protectFaction)>0;
  if(players&&protectedAlive&&enemies)return false;b.phase='done';b.result=players&&protectedAlive&&!enemies?'victory':'defeat';return true}
 const players=living(b).some(u=>u.side===0&&!u.summoned),enemies=living(b).some(u=>u.wild||u.side===1&&!u.summoned);
 if(players&&enemies)return false;
 b.phase='done';b.result=players?'victory':'defeat';return true;
}
function xpFor(u,n){if(u.side===0&&!u.summoned&&!u.undead)u.earned=(u.earned||0)+n;}
export function counterEligible(b,attacker,defender,event){return !!event&&!event.counterCommitted&&event.a==='melee'&&!event.reaction&&!event.counter&&!event.special&&b.phase!=='done'&&attacker.hp>0&&defender.hp>0&&!attacker.retreated&&!defender.retreated&&hostile(defender,attacker)&&defender.skills.melee>=3&&reactionsLeft(defender)>0&&dist(attacker,defender)===1}
export function counterRisk(b,u,a,t){if(a!=='melee'||t.skills.melee<3||reactionsLeft(t)<=0||t.hp<=0||dist(u,t)!==1)return {ready:false,expected:0};let own=predict(u,a,t,b),back=predict(t,'melee',u,b),survives=own.damage>=t.hp?1-own.solidHit:1;return {ready:true,expected:back.expectedDamage*Math.max(0,survives)}}
export function resolveCounter(b,attacker,defender,event,rng=Math.random){if(!counterEligible(b,attacker,defender,event))return null;const r=resolve(b,defender,'melee',attacker,rng,{counter:true,deferCounter:true});if(r)event.counterCommitted=true;return r}
export function resolve(b,u,a,t,rng=Math.random,opts={}){
 if(a==='summon')return null;const reaction=!!opts.reaction,counter=!!opts.counter,special=opts.special;
 if(special==='sweep'){if(a!=='melee'||u.hp<=0||u.retreated||!u.actions||!u.sweepTargets?.includes(t.id)||!hostile(u,t)||t.hp<=0||t.retreated||dist(u,t)!==1)return null;u.sweepTargets=u.sweepTargets.filter(id=>id!==t.id);}else if(counter){if(a!=='melee'||u.hp<=0||t.hp<=0||!hostile(u,t)||u.skills.melee<3||reactionsLeft(u)<=0||dist(u,t)!==1)return null;u.reactionSpent=reactionCap(u)-reactionsLeft(u)+1;u.counterUsed=true;addLog(b,u.name+' отвечает контратакой по '+t.name+'.')}
 else if(reaction){if(a!=='melee'||u.hp<=0||t.hp<=0||!hostile(u,t)||u.skills.melee<2||reactionsLeft(u)<=0||dist(u,t)!==1)return null;u.reactionSpent=reactionCap(u)-reactionsLeft(u)+1;u.reactionUsed=true;addLog(b,u.name+' перехватывает отход '+t.name+'.')}else{if(!canTarget(b,u,a,t))return null;const slot=spendSpellSlot(u,a);if(slot===null)return null;u.actions++;}u.facing=same(u,t)?u.facing:angleDirection(u,t);let e={a,actor:u.id,target:t.id,reaction,counter,special,damage:0,heal:0,miss:false,kill:false};
 if(a==='heal'){
  e.heal=Math.min(t.maxHp-t.hp,Math.round((8+stats(u).int*.60+u.skills.support*2)*Math.max(.5,1+effectModifier(t,'healing'))*moraleProfile(u,b).damage*(u.side===0&&u.id===b.leaderId&&perkActive(b,'medicine','healer')?1.10:t.side===0&&ordinaryBattleUnit(t)&&t.id!==b.leaderId&&perkActive(b,'medicine','care')?1.05:1)));t.hp+=e.heal;xpFor(u,12);addLog(b,`${u.name}: лечит ${t.name} на ${e.heal} HP.`);
 }else if(a==='cleanse'){for(const [key,spec] of Object.entries(SPELLS))if(spec.kind==='curse')delete t.status[key];delete t.status.poison;delete t.status.poisonSource;xpFor(u,12);addLog(b,`${u.name}: очищает ${t.name}.`)}
 else if(isSpell(a)){const spec=SPELLS[a],mass=isMassSpell(a,u),targets=mass?spellTargets(b,u,a):[t];e.effectTargets=targets.map(v=>v.id);e.mass=mass;e.duration=spellDurationInfo(b,u,a).turns;for(const target of targets){target.status??={};target.status[a]=Math.max(target.status[a]||0,spellDuration(b,u,target,a));}if(spec.guild){u.guildReady??={};u.guildReady[a]=b.round+spec.cooldown;}if(mass){u.spellReady??={};u.spellReady[spec.school]=b.round+3;}xpFor(u,12);addLog(b,`${u.name}: ${ACTIONS[a][0]}${mass?' (массовое)':''} — ${targets.map(x=>x.name).join(', ')}. ${spec.desc}. Длительность ${e.duration} собств. ход. цели.`)}
 else {
  const p=predict(u,a,t,b,opts);e.flank=p.flank.name;e.hitChance=p.hit;e.damageType=p.type;e.resistance=p.resistance;
  const outcome=attackOutcome(u,a,t,b,rng(),opts);e.outcome=outcome;e.variant=attackVariant(u,a,t,b);e.evade=outcome==='evade'||outcome==='glance-evade';e.block=outcome==='block'||outcome==='glance-block';e.partial=outcome.startsWith('glance-');
  if(['miss','evade','block'].includes(outcome)){e.miss=true;if(!t.illusion&&!t.summoned)xpFor(u,5);addLog(b,e.block?t.name+' полностью блокирует атаку '+u.name+'.':e.evade?t.name+' уклоняется от атаки '+u.name+'.':u.name+': промах по '+t.name+'.')}
  else if(t.illusion){e.damage=1;e.illusionTarget=true;if(dissolveIllusion(b,t,'hit'))(e.illusionsGone??=[]).push(t.id);}
  else {let raw=Math.max(1,Math.round(p.damage*(.9+rng()*.2)*(outcome==='glance-block'?.44:outcome==='glance-evade'?.36:1)*(special==='sweep'?.65:1)));const guard=protector(b,t);if(guard){const share=Math.min(guard.hp,Math.floor(raw*.40));if(share){guard.hp-=share;raw-=share;e.cover={id:guard.id,damage:share,kill:guard.hp<=0};addLog(b,guard.name+' принимает '+share+' урона вместо '+t.name+'.');if(guard.hp<=0){if(immortalHero(guard)){guard.unconscious=true;e.cover.knockedOut=true;addLog(b,guard.name+' теряет сознание, прикрывая союзника.')}else{if(!guard.summoned)xpFor(u,42);recordMoraleKill(b,u,guard);addLog(b,guard.name+' погибает, прикрывая союзника.')}}}}e.damage=Math.min(t.hp,Math.max(1,raw));t.hp-=e.damage;if(!t.summoned)xpFor(u,12+Math.round((e.damage+(e.cover?.damage||0))/4));
   if(t.hp<=0){e.kill=true;if(immortalHero(t)){t.unconscious=true;e.knockedOut=true;addLog(b,`${u.name} наносит ${e.damage}; ${t.name} теряет сознание.`)}else{if(!t.summoned)xpFor(u,42);recordMoraleKill(b,u,t);addLog(b,`${u.name} наносит ${e.damage} (${e.flank}); ${t.name} погибает.`)}}
   else {addLog(b,`${u.name}: ${e.damage} урона по ${t.name} (${e.flank}).`);if(!u.illusion&&u.skills.assassin>=3&&['melee','throw'].includes(a)&&resistance(t,'poison')<1){t.status.poison=2;t.status.poisonSource=u.id;}}
  }
 }
 if(u.illusion&&['melee','shot','throw','fire'].includes(a)&&dissolveIllusion(b,u,'attack'))(e.illusionsGone??=[]).push(u.id);
 commandEvent(b,u,{...e,damage:t.illusion?0:e.damage,effect:a==='cleanse'||isSpell(a)});markResult(b);if(!opts.deferCounter&&counterEligible(b,u,t,e))e.counterEvent=resolveCounter(b,u,t,e,rng);return e;
}
export const ILLUSION_RANGE=4,ILLUSION_TTL=3;
export const ILLUSION_DESCRIPTION='Копирует живого союзника или врага в радиусе 4; появляется на свободном соседнем гексе. 75% базового урона оригинала с пределом по уровню заклинателя, одна атака (даже промах) или первое пробившее попадание рассеивают копию. Без особых приёмов и реакций, максимум 3 её хода. Один призыв за бой.';
export function illusionBasicAttack(t){const s=t.skills||{},options=[['melee',s.melee||0],['shot',s.ranged||0],['fire',(s.arcane||0)>=2?s.arcane:0],['throw',(s.assassin||0)>=2?s.assassin:0]];options.sort((a,b)=>b[1]-a[1]||(a[0]==='melee'?1:b[0]==='melee'?-1:0));return options[0][1]>0?options[0][0]:'melee'}
export function illusionPosition(b,u,t){if(!u||!t)return null;return DIR.map((_,i)=>moveDir(u,i)).filter(p=>valid(p,b)&&!occupied(b,p)).sort((a,z)=>dist(a,t)-dist(z,t))[0]||null}
export function illusionEligible(b,u,t){return !!(b&&b.phase==='playing'&&u&&t&&u.hp>0&&t.hp>0&&!u.actions&&!u.retreated&&!t.retreated&&!u.undead&&!u.illusion&&!u.wild&&!necroRank(u)&&u.skills.arcane>=3&&spellSlotChoice(u,'summon')!==null&&!u.status?.['guild-silence']&&!u.status?.summoned&&!t.summoned&&!t.illusion&&!t.undead&&!t.wild&&dist(u,t)<=ILLUSION_RANGE&&illusionPosition(b,u,t))}
export function illusionTargets(b,u){return living(b).filter(t=>illusionEligible(b,u,t))}
export function dissolveIllusion(b,v,reason='hit'){if(!v?.illusion||v.dissolved)return false;v.hp=0;v.dissolved=true;v.corpseConsumed=true;delete v.status?.expires;v.illusionEnd=reason;addLog(b,v.name+' рассеивается '+(reason==='attack'?'после своей первой атаки.':reason==='hit'?'после попадания.':'по истечении срока.'));return true}
export function summon(b,u,t,point=illusionPosition(b,u,t)){
 if(!illusionEligible(b,u,t)||!point||!valid(point,b)||occupied(b,point)||dist(u,point)!==1)return null;
 if(spendSpellSlot(u,'summon')===null)return null;const seq=b.nextSummon??0;b.nextSummon=seq+1;
 const source={id:'illusion-'+seq,name:'Иллюзия · '+t.name,skills:clone(t.skills),stats:clone(t.stats),traits:clone(t.traits||[]),xp:t.xp||0,dead:false,training:null};
 const v=battleUnit(source,u.side,point);
 Object.assign(v,{...(u.alliance!==undefined?{alliance:u.alliance}:{}),summoned:true,illusion:true,illusionSource:t.id,illusionClass:unitClass(t),illusionFamily:family(t),illusionVisualFamily:sharedFallbackFamily(t),illusionPureMagic:pureMagicProfile(t),illusionVector:vectorKey(t),illusionHeroArtKey:immortalHero(t)?'hero-'+t.heroId:null,illusionAttack:illusionBasicAttack(t),illusionArtifactBonus:artifactBonus(t),illusionDamageCap:25+XP(u.xp)*2,ownerId:u.id,hp:1,maxHp:1,heals:0,facing:u.facing});
 v.status={expires:ILLUSION_TTL};b.units.push(v);u.status.summoned=true;u.actions++;xpFor(u,15);addLog(b,u.name+' создаёт иллюзию '+t.name+'. '+ACTIONS[v.illusionAttack][0]+'; исчезнет после первой атаки или попадания.');commandEvent(b,u,{effect:true});return v;
}
// Old in-progress generic spirits lacked a source to copy. Retain their genuine
// appearance and remaining time, remove the possibility of an immortal ghost.
export function migrateIllusions(b){let changed=0;if(!b)return changed;for(const v of b.units||[]){if(!v.summoned||v.undead||v.illusion)continue;Object.assign(v,{illusion:true,illusionLegacy:true,illusionClass:'Призванный дух',illusionFamily:'summoner',illusionVisualFamily:'summoner',illusionAttack:'melee',illusionDamageCap:25,name:'Иллюзия · старый дух',maxHp:1,hp:v.hp>0?1:0,heals:0});if(v.hp>0){v.status??={};v.status.expires=Math.min(ILLUSION_TTL,Math.max(1,v.status.expires||ILLUSION_TTL));delete v.status.poison;delete v.status.poisonSource}else{v.dissolved=true;v.corpseConsumed=true}changed++}if(b.pendingSpecial?.kind==='summon'&&b.pendingSpecial.stage==='start'&&!b.pendingSpecial.target){delete b.pendingSpecial;changed++}return changed}
// A corpse is the exact dead entity in the battle journal; one use per death.
export function necroMinions(b,u){return living(b).filter(x=>x.undead&&x.ownerId===u.id).sort((a,z)=>(a.raisedOrder??0)-(z.raisedOrder??0))}
function necroReady(b,u,a){return !!(b&&u&&b.phase==='playing'&&current(b)===u&&b.units.includes(u)&&u.hp>0&&!u.retreated&&!u.actions&&!u.wild&&!u.status?.['guild-silence']&&necroRank(u)>0&&spellSlotChoice(u,a)!==null)}
export function necroSummonPositions(b,u){return u?DIR.map((_,i)=>moveDir(u,((u.facing||0)+i)%6)).filter(p=>valid(p,b)&&!occupied(b,p)):[]}
export function canNecroSummon(b,u){return necroReady(b,u,'raise')&&necroSummonPositions(b,u).length>=necroSkeletonCount(u)}
export function corpseCandidate(b,u,c,action='reanimate'){return action==='reanimate'&&necroReady(b,u,action)&&necroRank(u)>=2&&!!c&&b.units.includes(c)&&c!==u&&!immortalHero(c)&&!c.unconscious&&c.hp<=0&&!c.retreated&&!c.corpseConsumed&&!c.dissolved&&!c.illusion&&!c.undead&&!c.summoned&&!c.wild&&valid(c,b)&&!occupied(b,c)}
export function corpseEligible(b,u,c,action='reanimate'){return corpseCandidate(b,u,c,action)&&dist(u,c)===NECRO_RANGE}
export function corpsesAt(b,u,p,action='reanimate'){return b.units.filter(c=>same(c,p)&&corpseEligible(b,u,c,action));}
export function necroRevivalTargets(b,u){return (b?.units||[]).filter(c=>corpseEligible(b,u,c,'reanimate'))}
export function validNecroRevival(b,u,targets){return Array.isArray(targets)&&targets.length>0&&targets.length<=NECRO_REVIVE_CAP&&new Set(targets.map(x=>x?.id)).size===targets.length&&new Set(targets.map(x=>x&&key(x))).size===targets.length&&targets.every(c=>corpseEligible(b,u,c,'reanimate'))}
function necroMinion(b,u,point,corpse=null){let seq=Math.max(0,Math.floor(Number(b.nextSummon)||0)),id;do{id='undead-'+seq++;}while(b.units.some(x=>x.id===id));b.nextSummon=seq;let v;if(corpse){const c=corpse,e={...makeUnit(seq,()=>.5,'dead'),name:c.name,traits:clone(c.traits),stats:clone(c.stats),skills:clone(c.skills),xp:c.xp||0};v=battleUnit(e,u.side,point);v.originalFamily=family(c);v.originalClass=unitClass(c);v.originalName=c.name;v.undead='warrior';v.name=c.name+' · нежить';v.maxHp=v.hp=Math.max(1,stats(e).hp);}else{const e=makeUnit(seq,()=>.5,'skeleton');e.name='Скелет';e.xp=0;e.traits=[];e.skills=emptySkills();e.skills.melee=1;e.stats={hp:25,str:8,dex:8,def:3,int:0};v=battleUnit(e,u.side,point);v.undead='skeleton';v.maxHp=v.hp=25;}Object.assign(v,{...(u.alliance!==undefined?{alliance:u.alliance}:{}),id,ownerId:u.id,raisedOrder:seq-1,summoned:true,necroSource:corpse?'reanimate':'raise',permanentNecro:necroRank(u)===3,battleOnly:necroRank(u)<3,facing:u.facing,heals:0,earned:0});return v;}
export function necroCast(b,u,action,targets=[]){let points,corpses;if(action==='raise'){if(!canNecroSummon(b,u))return [];points=necroSummonPositions(b,u).slice(0,necroSkeletonCount(u));corpses=[];}else if(action==='reanimate'){if(!validNecroRevival(b,u,targets))return [];corpses=targets.slice();points=corpses.map(c=>({q:c.q,r:c.r}));}else return [];if(spendSpellSlot(u,action)===null)return [];const out=[];points.forEach((point,i)=>{const c=corpses[i]||null,v=necroMinion(b,u,point,c);if(c)c.corpseConsumed=true;b.units.push(v);out.push(v)});u.actions++;xpFor(u,15);commandEvent(b,u,{effect:true});addLog(b,u.name+': '+(action==='raise'?'призывает скелетов — '+out.length:'воскрешает '+out.map(v=>v.originalName).join(', '))+' · '+necroLifeText(u)+'.');return out;}
// Legacy method returns first entity; new UI/AI use the full atomic cast.
export function necroRaise(b,u,c,action='raise'){return necroCast(b,u,action,action==='reanimate'?(Array.isArray(c)?c:[c]):[])[0]||null;}

export function migrateSkeletonLife(b){
 let changed=0;for(const u of b?.units||[]){if(u.undead==='skeleton'&&u.hp>0&&Object.prototype.hasOwnProperty.call(u.status||{},'expires')){delete u.status.expires;u.battleOnly=true;changed++}}return changed;
}
export function turnEnd(b){
 const events=[];if(b.phase==='done')return events;
 let u=current(b);if(u){for(let s of Object.keys(SPELLS))if(u.status[s]&&!--u.status[s]){delete u.status[s];events.push({kind:SPELLS[s].kind==='curse'?'curseExpire':'blessExpire',unit:u.id,spell:s})}
 if(u.status.poison){if(u.hp>0&&resistance(u,'poison')<1){let dmg=Math.min(5,u.hp);u.hp-=dmg;events.push({kind:"poisonTick",unit:u.id,damage:dmg});addLog(b,`${u.name}: яд −${dmg} HP.`);if(u.hp===0){if(immortalHero(u)){u.unconscious=true;addLog(b,`${u.name} теряет сознание от яда.`)}else{let source=b.units.find(x=>x.id===u.status.poisonSource);if(source)xpFor(source,42);recordMoraleKill(b,source,u);addLog(b,`${u.name} погибает от яда.`)}}}if(!--u.status.poison){delete u.status.poison;delete u.status.poisonSource;}}
 if(u.undead!=='skeleton'&&u.status.expires&&!--u.status.expires){if(u.hp>0&&u.illusion){if(dissolveIllusion(b,u,'expiry'))events.push({kind:'guardianExpire',unit:u.id,illusion:true})}else{if(u.summoned&&!u.undead&&u.hp>0)events.push({kind:'guardianExpire',unit:u.id});u.hp=0;addLog(b,`${u.name}: срок призыва истёк после трёх собственных ходов.`)}}}
 advanceTurn(b);return events
}
export function finishBattle(state){
 const b=state.battle;if(!b||b.phase!=='done')return null;
 const result={result:b.result,round:b.round,fallen:[],retreated:[],experience:0,at:Date.now()};migrateArtifacts(state);const artifact=grantArtifactReward(state,b);if(artifact)result.artifactReward=artifact;matureBonds(state,b);const commandGain=matureCommand(state,b);if(commandGain)result.commandGain=commandGain;
 for(const v of b.units.filter(u=>u.side===0&&!u.summoned)){
  const u=findRosterUnit(state,v.id);if(!u)continue;u.spellSpent=spellSlotSpent(v);if(u.undead){u.dead=v.hp<=0;u.hp=Math.max(0,v.hp);u.maxHp=v.maxHp;u.training=null;delete u.artifactKit;if(u.dead)result.fallen.push(u.name);continue;}
  if(immortalHero(u)){u.dead=false;u.training=null;delete u.unconscious;if(v.hp<=0){(result.unconscious??=[]).push(u.name);}if(b.result==='defeat'){u.heroStatus='tavern';(result.tavern??=[]).push(u.name);}else u.heroStatus='available';if(v.retreated)result.retreated.push(u.name);result.experience+=awardXP(u,(v.earned||0)+(!v.retreated&&b.result==='victory'?55:!v.retreated&&b.result==='draw'?35:0));if(v.hp<=0||b.result==='defeat')continue;}
  if(v.hp<=0){u.dead=true;u.training=null;delete u.artifactKit;result.fallen.push(u.name);continue;}
  
if(!immortalHero(u)){if(v.retreated){result.retreated.push(u.name);result.experience+=awardXP(u,v.earned||0);}else result.experience+=awardXP(u,Math.round(((v.earned||0)+(b.result==='victory'?55:b.result==='draw'?35:20))*(v.id!==b.leaderId&&perkActive(b,'leadership','mentor')?1.10:1)));}
 }
 state.team=state.team.filter(id=>!state.roster.find(u=>u.id===id)?.dead);
 const retained=[];if(!b.testMode){const seen=new Set();for(const v of b.units){if(v.side!==0||!v.summoned||!v.undead||v.hp<=0||v.retreated||v.wild||v.dissolved||v.battleOnly||v.permanentNecro===false||seen.has(v.id)||!v.ownerId||!ownerAlive(b,v))continue;seen.add(v.id);retained.push(storeUndead(state,v,v.ownerId));}retained.push(...migrateNecromancy(state,b));if(b.result!=='defeat')for(const v of retained){if(state.team.length>=5)break;if(v.necroOwnerId===state.leaderId||state.team.includes(v.necroOwnerId))state.team.push(v.id);}if(retained.length)result.necroRetained=retained.map(v=>({id:v.id,name:v.name,reserve:!state.team.includes(v.id)}));}
 if(state.heroSchema===HERO_SCHEMA&&state.leaderId){const leader=findRosterUnit(state,state.leaderId);if(leader?.dead||leader?.heroStatus==='tavern'){if(leader?.dead)delete state.squads[state.leaderId];else state.squads[state.leaderId]={leaderId:state.leaderId,followers:state.team.slice()};state.leaderId=null;if(leader?.heroStatus==='tavern')state.team=[]}else syncSquad(state)}
 state.battle=null;state.history.unshift(result);return result;
}
// Approximate one-round tactical value: effective recipients, relevance to current
// combat, and no reward for refreshing an almost-full duration.
export function bestStatusSpell(b,u,all=available(u)){let best=null;for(const a of all){if(!isSpell(a)||!spellReady(b,u,a))continue;const spec=SPELLS[a],mass=isMassSpell(a,u),eligible=spellTargets(b,u,a).filter(t=>usefulSpellTarget(b,u,a,t));const value=t=>{const near=living(b).filter(v=>hostile(t,v)).some(v=>dist(t,v)<=stats(t).move+1),physical=!!(t.skills.melee||t.skills.ranged||t.skills.assassin),magic=!!t.skills.arcane;let v=(a==='bless'||a==='curse')?9+(physical||magic?3:0):a==='ward'||a==='frailty'?6+(near?3:0):a==='focus'||a==='blind'?7+(physical||magic?2:0):5+(near?0:3);if(t.status?.[a])v*=.35;if(t.summoned)v*=.65;if(t.hp/t.maxHp<.25)v*=.6;return v;};const ranked=eligible.map(t=>({t,score:value(t)})).sort((x,y)=>y.score-x.score||x.t.id.localeCompare(y.t.id));if(!ranked.length)continue;const score=(mass?ranked.reduce((n,t)=>n+t.score,0)*1.1:ranked[0].score)*(.7+.15*spellDurationInfo(b,u,a).turns);if(!best||score>best.score)best={action:a,target:ranked[0].t,score};}return best}
export function bestIllusionChoice(b,u){let best=null;for(const t of illusionTargets(b,u)){const at=illusionPosition(b,u,t),attack=illusionBasicAttack(t),copy={...t,...at,id:'preview-copy',side:u.side,alliance:u.alliance,illusion:true,illusionFamily:family(t),illusionArtifactBonus:artifactBonus(t),illusionDamageCap:25+XP(u.xp)*2,status:{},summoned:true};const foes=living(b).filter(e=>hostile(u,e));let score=0;for(const foe of foes){const d=dist(at,foe),value=predict(copy,attack,foe,b).expectedDamage*(attack==='melee'&&d>1?Math.max(.25,1-d*.13):1);score=Math.max(score,value)}score+=8; // one successful incoming hit consumes the decoy
 if(!best||score>best.score)best={action:'summon',target:t,point:at,score}}return best}
export function aiAction(b,u,rng=Math.random){
 const allies=living(b).filter(t=>!hostile(u,t)),opponents=living(b).filter(t=>hostile(u,t)),closest=u.wild?[...opponents].sort((a,z)=>dist(u,a)-dist(u,z)||a.id.localeCompare(z.id))[0]:null,enemies=u.wild?(closest?[closest]:[]):opponents;
 if(!enemies.length||u.hp<=0||u.retreated)return {action:'end'};
 if(b.factionObjective==='protect-villagers'&&u.side===b.protectFaction){
  if(u.actions)return {action:'end'};
  const danger=enemies.some(x=>dist(u,x)<=2),injured=u.hp/u.maxHp<.30;
  if(injured&&canFlee(b,u))return {action:'flee'};
  if(injured&&!u.moved&&(!danger||living(b).filter(x=>x.side===0&&!x.summoned).length>1)){
   const exits=battleCells(b).filter(p=>factionExit(b,p,u.side)),pathsList=[...paths(b,u).values()].filter(p=>p.length);
   const cost=p=>Math.min(...exits.map(c=>dist(p,c)))+Math.max(0,3-Math.min(...enemies.map(t=>dist(p,t))))*2;
   pathsList.sort((a,z)=>cost(a.at(-1))-cost(z.at(-1))||a.length-z.length);
   if(pathsList.length&&cost(pathsList[0].at(-1))<cost(u))return {action:'move',path:pathsList[0]};
  }
  const near=enemies.filter(t=>canTarget(b,u,'melee',t)).sort((a,z)=>a.hp-z.hp||a.id.localeCompare(z.id));
  if(near.length)return {action:'melee',target:near[0]};
  if(!u.moved){
   const pathsList=[...paths(b,u).values()].filter(p=>p.length);
   if(injured&&!danger){const exits=battleCells(b).filter(p=>factionExit(b,p,u.side));const cost=p=>Math.min(...exits.map(c=>dist(p,c)));pathsList.sort((a,z)=>cost(a.at(-1))-cost(z.at(-1))||a.length-z.length);if(pathsList.length&&cost(pathsList[0].at(-1))<cost(u))return {action:'move',path:pathsList[0]};}
   const nearby=enemies.filter(t=>dist(u,t)<=stats(u).move+1).sort((a,z)=>dist(u,a)-dist(u,z)||a.hp-z.hp);
   if(nearby.length){const cost=p=>Math.min(...nearby.map(t=>dist(p,t)));pathsList.sort((a,z)=>cost(a.at(-1))-cost(z.at(-1))||a.length-z.length);if(pathsList.length&&cost(pathsList[0].at(-1))<cost(u))return {action:'move',path:pathsList[0]};}
  }
  return {action:'guard'};
 }
 if(u.actions)return specialReady(b,u,'quickGuard')&&enemies.some(t=>dist(u,t)<=stats(t).move+1||available(t).some(a=>LONG_RANGE.includes(a)))?{action:'quickGuard'}:{action:'end'};
 if(b.tacticsVersion===TACTICS_VERSION&&!u.summoned&&!u.undead&&!u.wild&&u.hp/u.maxHp<.15){if(canFlee(b,u))return {action:'flee'};if(b.layout!==THREE_PETAL&&!u.moved&&enemies.every(t=>dist(u,t)>FLEE_RADIUS)){const c=offset(u.q,u.r).c;let escape=[...paths(b,u).values()].filter(path=>path.length&&enemies.every(t=>dist(path.at(-1),t)>FLEE_RADIUS)&&Math.abs(offset(path.at(-1).q,path.at(-1).r).c-(u.side===0?0:COLS-1))<Math.abs(c-(u.side===0?0:COLS-1))).sort((a,z)=>Math.abs(offset(a.at(-1).q,a.at(-1).r).c-(u.side===0?0:COLS-1))-Math.abs(offset(z.at(-1).q,z.at(-1).r).c-(u.side===0?0:COLS-1))||a.length-z.length)[0];if(escape)return {action:'move',path:escape};}}
 if(b.tacticsVersion===TACTICS_VERSION&&specialReady(b,u,'sweep')&&sweepTargets(b,u).length>=2){const targets=sweepTargets(b,u),sum=targets.reduce((n,t)=>n+predict(u,'melee',t,b).expectedDamage*.65,0);if(sum>Math.max(...targets.map(t=>predict(u,'melee',t,b).expectedDamage))*1.15)return {action:'sweep'};}
 if(b.tacticsVersion===TACTICS_VERSION&&specialReady(b,u,'cover')&&u.hp>u.maxHp*.55){const target=allies.filter(t=>canCover(b,u,t)&&!protector(b,t)&&t.hp<t.maxHp*.32&&enemies.some(e=>dist(e,t)<=2)).sort((a,z)=>a.hp/a.maxHp-z.hp/z.maxHp)[0];if(target)return {action:'cover',target};}
 const all=available(u).filter(a=>!u.wild||!['heal','cleanse','summon','raise','reanimate'].includes(a)&&SPELLS[a]?.kind!=='buff');
   if(necroRank(u)&&!u.actions&&!u.wild){
   if(all.includes('reanimate')&&necroRank(u)>=2){const bodies=necroRevivalTargets(b,u).sort((a,z)=>z.maxHp-a.maxHp||a.id.localeCompare(z.id)),selected=[];for(const c of bodies){if(selected.length>=NECRO_REVIVE_CAP)break;if(!selected.some(x=>same(x,c)))selected.push(c)}if(selected.length)return {action:'reanimate',target:selected};}
   if(all.includes('raise')&&canNecroSummon(b,u))return {action:'raise'};
  }
if(all.includes('heal')){const heal=allies.filter(t=>canTarget(b,u,'heal',t)&&t.hp<t.maxHp*.72).sort((a,z)=>a.hp/a.maxHp-z.hp/z.maxHp)[0];if(heal)return {action:'heal',target:heal}}
 if(all.includes('cleanse')){const t=allies.find(t=>canTarget(b,u,'cleanse',t));if(t)return {action:'cleanse',target:t}}
 const attacks=all.filter(a=>['melee','shot','throw','fire'].includes(a));
 // A melee-only fighter sometimes holds the center while an unspent opponent
 // can close distance this phase. A waited turn can never be deferred again.
 if(!u.wild&&canWait(b,u)&&attacks.length===1&&dist(u,enemies.reduce((a,t)=>dist(u,t)<dist(u,a)?t:a,enemies[0]))>1&&b.turns.slice(b.cursor+1).some(id=>enemies.some(t=>t.id===id&&dist(u,t)<=stats(t).move+1))&&(b.round+u.q+u.r+100)%3===0)return {action:'wait'};

 let best=null;for(const a of attacks)for(const t of enemies)if(canTarget(b,u,a,t)){let p=predict(u,a,t,b);let score=p.expectedDamage-counterRisk(b,u,a,t).expected*.80+(p.damage>=t.hp?15*p.solidHit:0)+(1-t.hp/t.maxHp)*10+(t.skills.support?4:0);if(!best||score>best.score)best={action:a,target:t,score}}
 const spell=bestStatusSpell(b,u,all);if(spell&&spell.score>(best?.score||0)+2)return spell;
 const copy=all.includes('summon')?bestIllusionChoice(b,u):null;if(copy&&copy.score>(best?.score||0)+2)return copy;
 if(best){
  if(!u.moved&&LONG_RANGE.includes(best.action)){
   // Seek a firing hex only when its advantage beats the actual shot now.
   const now=predict(u,best.action,best.target,b),base=now.expectedDamage;
   let upgrade=null;for(const path of paths(b,u).values()){if(!path.length)continue;const p=path.at(-1),v={...u,...p};if(!canTarget(b,v,best.action,best.target))continue;
    const z=predict(v,best.action,best.target,b),gain=z.expectedDamage-base-path.length*.4-opportunityRisk(b,u,path).expected*.9;
    if(gain>4&&(!upgrade||gain>upgrade.gain))upgrade={action:'move',path,gain};}
   if(upgrade)return {...upgrade,disengage:b.tacticsVersion===TACTICS_VERSION&&specialReady(b,u,'disengage')&&opportunityRisk(b,u,upgrade.path).count>0};
  }
  return best;
 }
 if(copy)return copy;
 if(spell)return spell;
 if(!u.moved){
  let bestPath=null;const reachable=paths(b,u),preferred=Math.max(1,...attacks.map(a=>range(a,u)));
  for(const path of reachable.values()){if(!path.length)continue;const p=path.at(-1);let score=-Infinity;
   for(const t of enemies){const d=dist(p,t);let candidate=-d+(d<=preferred?8:0)+(d===1&&preferred===1?4:0);if(d===1){let tmp={...u,...p};candidate+=flank(tmp,t).mult*2};if(preferred>1&&d===1)candidate-=2;score=Math.max(score,candidate)}
   score-=path.length*.08+opportunityRisk(b,u,path).expected*.32;if(!bestPath||score>bestPath.score)bestPath={action:'move',path,score}
  }
  if(bestPath)return {...bestPath,disengage:b.tacticsVersion===TACTICS_VERSION&&specialReady(b,u,'disengage')&&opportunityRisk(b,u,bestPath.path).count>0};
 }

 return {action:'guard'}
}
