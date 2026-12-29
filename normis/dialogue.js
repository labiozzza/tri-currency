// Reusable data-driven conversations. The graph carries only validated flags;
// game effects are explicit commands handled by the caller after durable save.
export const DIALOGUE_SCHEMA=1;
const option=(id,text,next=null,effect=null)=>({id,text,next,effect});
const line=(text,options,speaker='npc')=>({text,options,speaker});
const leave=option('leave','Уйти.');
const later=option('later','Мне нужно немного времени.',null,'delay');
const no=option('refuse','Я пока не могу помочь.', 'refused','refuse');
const yes=(text='Я помогу.')=>option('accept',text,'accepted','accept');
export const DIALOGUES=Object.freeze({
 yard:{start:line('Путник! Помоги нам. Трое вооружённых людей гонят жителей к старым воротам. У нас только вилы, а дети ещё не ушли из деревни.',[yes(),option('ask','Кто напал? Почему именно на деревню?','why'),option('plan','Сколько вас? Есть ли у нападающих лучники?','plan'),later,no]),
 why:line('Наёмники требуют плату за проход. Мы отказались отдавать последний хлеб. Они достали мечи. Глеб, Радомир и Твердислав ещё держатся на площади.',[option('plan','Понял. Сколько нас будет?','plan'),yes('Я не оставлю вас одних.'),later,no]),
 plan:line('Три мечника и трое наших. Мы будем держаться вместе, но вы командуете своим героем. В бою советую сближаться и бить одну цель за другой.',[yes('Пойдём, выведите меня к площади.'),option('ask','Что случилось с деревней?','why'),later]),
 accepted:line('Благодарю! Площадь за обозом, на северо-востоке. Мы не станем вступать в бой, пока ты сам не подойдёшь и не дашь знак.',[option('close','Я найду дорогу.')]),
 refused:line('Я понимаю. Если передумаешь, ищи меня у колодца. Мы не уйдём, пока не спасём остальных.',[leave,yes('Погоди. Я всё же помогу.')]),
 revisit:line('Ты вернулся. Люди ещё держатся. Что решил?',[yes(),option('plan','Напомни, сколько противников.','plan'),later,no]),
 ready:line('Ты принял просьбу. Подойди к позолоченному знамени у площади. Там можно осмотреть обстановку и начать схватку.',[leave,option('plan','Повтори план.','plan')]),
 done:line('Спасибо за помощь, путник. Деревня выстояла. Ступай к Богдану у сторожевой башни, он обучает дружинников.',[leave])},
 watch:{start:line('Я Богдан, старший ратник. Ты спас жителей, но важно знать, когда противник может перехватить тебя. Готов освоить защиту и реакцию?',[yes('Покажи мне.'),option('ask','Что такое ответное действие?','why'),option('plan','Чем быстрая защита отличается от обычного хода?','plan'),later,no]),
 why:line('Уходя от противника, который стоит рядом, ты можешь получить перехват. Одно ответное действие расходуется на раунд.',[yes('Хочу попробовать.'),option('plan','А быстрая защита?','plan'),later]),
 plan:line('Щитоносец может потратить бонусное действие на быструю защиту, оставив себе основной удар. В учебном бою попробуй оба правила.',[yes('Начнём тренировку.'),later,no]),
 accepted:line('Подходи к знамени тренировочного двора. Там начнём только после твоего согласия.',[leave]),
 refused:line('Не торопись. Возвращайся, когда будешь готов.',[leave,yes('Я готов.')]),
 revisit:line('Ну что, готов к уроку?',[yes('Да.'),option('ask','Повтори правила перехвата.','why'),later,no]),
 ready:line('Двор отмечен знаменем. Иди туда, когда будешь готов.',[leave,option('plan','Напомни про защиту.','plan')]),
 done:line('Хорошая работа. Теперь поговори с послушником у часовни.',[leave])},
 chapel:{start:line('Я Лад. Мечи спасают тело, но благословение может изменить исход боя. Хочешь изучить, как поддерживать свою дружину?',[yes('Научи меня благословению.'),option('ask','На кого можно наложить благословение?','why'),option('plan','Как узнать, действует ли оно?','plan'),later,no]),
 why:line('На союзника. Открой книгу заклинаний на моём ходу, выбери благословение и укажи цель.',[yes('Давай попробуем.'),option('plan','Как проверить эффект?','plan'),later]),
 plan:line('Коснись союзника в бою: в его карточке появятся действующие эффекты. Я покажу это на учебном поединке.',[yes('Готов к уроку.'),later,no]),
 accepted:line('Иди к знамени. На тренировочной площадке примени благословение хотя бы один раз и выиграй схватку.',[leave]),
 refused:line('Знание не исчезает. Возвращайся, когда пожелаешь.',[leave,yes('Я готов.')]),
 revisit:line('Продолжим обучение?',[yes('Да.'),option('ask','Повтори, как благословить союзника.','why'),later,no]),
 ready:line('Урок ждёт тебя на отмеченной площадке.',[leave,option('plan','Напомни про эффекты.','plan')]),
 done:line('Теперь ты знаешь основы движения, реакции и поддержки. Дальше путь за пределы тренировочного двора.',[leave])},
 encounter:{start:line('Ты подошёл к месту испытания. Отсюда можно начать подготовку к бою. Ты готов?',[option('begin','Начать схватку.',null,'battle'),option('later','Я ещё осмотрюсь.',null,'delay')])},
 locked:{start:line('Пока что рано идти дальше. Сначала заверши текущее обучение и возвращайся.',[leave])},
 sign:{start:line('На выцветшей табличке: «Справа сторожевая башня и учебный двор. За ними — часовня. Проход на королевскую дорогу открыт после обучения».',[leave],'narrator')}
});
export function validateDialogue(graph){
 for(const [id,node] of Object.entries(graph)){if(!node.text||!node.options?.length)throw Error('Empty dialogue node '+id);const seen=new Set();for(const o of node.options){if(!o.id||seen.has(o.id)||o.next&&!graph[o.next])throw Error('Invalid choice '+id);seen.add(o.id)}}
 return true
}
Object.values(DIALOGUES).forEach(validateDialogue);
export function chooseDialogue(graph,node,id){const choice=graph[node]?.options.find(o=>o.id===id);return choice?{node:choice.next,effect:choice.effect,text:choice.text,closed:!choice.next}:null}
