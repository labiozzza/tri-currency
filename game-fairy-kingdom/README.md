# Колокол Рассвета

Отдельная офлайн PWA **Сказочное королевство / Fairy Kingdom**, без сервера, SDK, рекламы, аналитики и сетевых ассетов. Состояние хранится в LocalStorage этого браузера; очистка данных сайта удаляет сохранения. Показ в телефоне адаптируется к вертикальному и горизонтальному экрану. У браузера есть собственные функции системного масштабирования, не управляемые игрой.

## Запуск

```sh
# Из game-fairy-kingdom/
node precache.mjs
cd ..
python3 -m http.server 4371 --bind 127.0.0.1
```

Превью: `http://127.0.0.1:4371/game-fairy-kingdom/`. Для публикации просто скопируйте содержимое каталога в `fairy-kingdom/` на HTTPS-ветке Pages. Оставьте пути относительными: scope и ключи service worker ограничены каталогом этой игры; не кладите worker в корень общего сайта. После обновления содержимого сначала перегенерируйте `precache.json` (вместе с идентификатором `sw.js`). Кэш становится доступен после первого полного запуска онлайн.

## Игровой цикл

100 рубежей, десять глав по десять. Первые 30 рубежей последовательно открывают башни, бойцов, героев, слоты и активные способности. Победа открывает следующий рубеж; карта позволяет повторить пройденное. Восстанавливается текущая волна, площадки, золото и фаза персонажей, а не только номер уровня. Поставьте башню на свободный знак «+», начните волну, проверьте радиус и приоритет. Наземный страж удерживает отдельную цель, гончая быстро перехватывает на расстоянии, дух работает и против летучих врагов. Солнечный луч бьёт одну бронированную цель, кристалл даёт замедление группы, стрелки особенно полезны против мышей. Палитра ограничена на части площадок сюжетных глав. На рубежах 11–25 Киса помогает лунной печатью; с рубежа 26 она полноценный боец. Обычные мечники удерживают врага, лучники отрядов стреляют дистанционно, монахи лечат раненых бойцов рядом либо атакуют энергией.

## Устройство

- `campaign.mjs`: простые массивы глав и рубежей. Путь задаётся полилинией из точек `[x,y]` в мире `600×640`; `pads` — точки строительства с уникальным `id`, координатами и необязательным `allowed` (массив идентификаторов). Волна — группы `{type,count,every,delay?}`, секунды между появлениями, порядок групп фиксирован. Уровень задаёт начальные `gold/lives`, сценарий и масштаб угрозы. Номера, маршруты и данные не зависят от графики.
- `engine.mjs`: чистая модель, 60 шагов/сек (целое число тиков), независима от DOM, FPS, звука и картинок. Состояния `ready/wave/won/lost`, общеупотребимый контракт `newGame(index), buy, upgrade, sell, target, startWave, step, summonKisa, restore`. Методы изменяют переданное состояние; сериализация обычным JSON. Три приоритета: `first/strong/last`. Имена визуальной геометрии совпадают с идентификаторами игровых сущностей.
- `ui.mjs` управляет вводом, сохранением, картой и звуком; `render.mjs` рисует одно Canvas-поле, а не симулирует бой.
- `assets/art.json` привязывает изображения к фонам, башням, юнитам и эффектам. Запись — относительный путь, либо `{file,anchor:[x,y],states:{idle:[…],walk:[…],attack:[…]}}`. Координаты якоря нормализованы (0–1), обычно центр ступней. Состояния могут ссылаться на отдельные файлы или на обрезки `{file,rect:[x,y,w,h]}` спрайтлиста. Киса: покадровые изображения празднования, ходьбы, действия и покоя; сцена использует собственно действие. Страж и гоблин имеют по 4 кадра шага и по 2 кадра атаки/поражения; остальные позы дополняют покачивание и разворот. Эти эффекты не меняют игровую коллизию. Исходные иллюстрации сгенерированы в ImageGen; `pack-art.py` выполняет только оптимизацию и сборку атласов из одобренного исходного пакета.
- `assets/audio.json` описывает музыку главы и 10 событий. Аудио запускается после первого жеста, отдельно включаются музыка и эффекты. `tools-audio.py` генерирует оригинальные стереофонические композиции и звуковые эффекты из собственных гармоний, огибающих, физически вдохновлённого тона и инструментальных шумов. Без сторонних записей и runtime генерации. NumPy/FFmpeg нужны разработчику только для пересборки звуковых файлов.
- `node tests/balance.mjs` проходит 100/100 уровней детерминированной стратегией, проверяет поражение без защиты, восстановление той же симуляции, механику спавна и Кисы. Это проверка разрешимости, не доказательство удобства каждого уровня для новичков.
- `PLAYWRIGHT_MODULE=/path/to/playwright node tests/smoke-browser.cjs` проверяет Chrome и реальные клики по полю/кнопкам. `GAME_URL` задаёт адрес, `ARTIFACTS` каталог кадров. Отдельная визуальная проверка требуется при изменении спрайтов или оформления.

Новый уровень = запись кампании + путь/волны + проверка баланса. Новый тип — запись с числовой механикой в движке и соответствующий ключ изображений; очистка кэша или SDK не нужны.

## Immersive game UI / RPG and survival update

- Full-screen title, campaign trail, battlefield HUD, contextual pad actions and warrior barracks. Portrait / landscape share one deterministic simulation; the rendered world uses a single continuous biome background.
- Four named story classes (Свят, Тис, Ива, Киса), up to three deployment slots unlocked progressively, experience and three independent skill ranks. Existing full legacy rosters retain every old hero plus the new Kisa. Deploy from the pad panel (a hero may share one tower pad). Earn XP as a deployed warrior by surviving waves; renown recruits new warriors.
- Five survival stages, each with its own ordinary/hard records; each endlessly generates progressively more difficult waves. Campaign and survival keep separate run saves. Confirm switching to a different active arena or campaign level; accumulated medals, roster and records are not wiped.
- Real 60 Hz windup, release, flight, impact and recovery events (not cosmetic health drains); hit sparks and damage text align with actual HP reduction. Original arrow/magic tracks preserved, redesigned organic UI and melee audio.
- Existing `fairy-kingdom-save-v1` is retained; old runs get a validated campaign-mode metadata migration without new rewards for old completed waves. Atomic localStorage stores both mode sessions and ledger; idempotent rewards prevent duplicate XP or renown after reload. All art/audio/assets/module bytes are hash-validated before service worker activation.
- Validation: `node tests/balance.mjs` (100 campaign maps with no RPG advantage), `node tests/rpg-engine.mjs` (exact strike/HP and save, roster and all 5 survival maps), `node precache.mjs` before local browser tests and release. Browser test requires a localhost/HTTPS static root and Playwright with actual Chrome.

Browser regression: `GAME_URL=http://127.0.0.1:43060/game-fairy-kingdom/ PLAYWRIGHT_MODULE=playwright node tests/rpg-browser.cjs` exercises actual UI campaign stages 1–3 and 100 with legal tower policies and unlocks. `BASELINE_DIR=/path/to/old/game-fairy-kingdom node tests/cache-migration-browser.cjs` verifies stale CDN rejection and exact old live save migration in private Chrome. `node tests/assets.mjs` validates every referenced frame, audio and manifest digest. See AUDIO-PROVENANCE.md and render-foley.py for source foley.

### Safe update recovery

If a cached or home-screen copy still shows the older game, open `/fairy-kingdom/update.html` with internet access. The updater is a distinct path deliberately absent from older caches; it requests the current network-only `update-release.json` (publish this alongside runtime assets), registers the same worker scope with `updateViaCache: none`, checks the active worker version and complete validated cache, and only then offers a manual return to the game. It never clears storage, unregisters the worker or reloads another game page. The visible version badge on the home menu identifies the active cache. Standalone iOS home-screen apps may use a separate storage container from Safari; physical iPhone behavior is not inferred from WebKit emulation.

Regression: `BASELINE_V1=/path/to/v1 BASELINE_RPG=/path/to/rpg node tests/update-browser.cjs` tests real Chrome and WebKit old saves, stale candidate rejection, verified update, manual offline open and continuation.

## TD100 staged story and active hero commands

- See CAMPAIGN_TD100.md: 10 chapters × 10 original authored routes, pre/post story dialogue, optional replay and mastery, exact unlock metadata. Original first 50 level IDs, paths and waves remain intact.
- Campaign gates use unlocks(g); prior in-progress ruleset1 battles retain original six tower/three hero access and saved difficulty. New campaign starts with one tower, gradually opens classes and abilities through level30. Separate survival keeps all classes available.
- Hero selection from actual on-field actor or deployed roster. moveWarrior reserves destination and physically moves during waves; withdrawWarrior retreats and keeps independent redeploy cooldown; castUltimate has actual timed windup/impact and independent persistent cooldown per hero. Select party replacement explicitly; no old hero disappears.
- Свят summons two temporary swordsmen (L10), Тис area arrows (L17), Ива frost wave (L24), Киса finite protective circle (L27); Kisa standard ability can shield a wounded nearby ally. Monks heal only actually injured troops on projectile impact and otherwise cast hostile energy; archer recruits are distinct ranged soldiers. Original Kisa cameo remains distinct from playable hero art.
- 56 new original generated TD100 tower/unit/hero/VFX PNGs, 12 new original authored audio cues (AUDIO-PROVENANCE-v3.md / render-v3.py). Active audio and visual effects follow engine events, not speculative damage.
- tests/campaign-100.mjs, tests/td100-mechanics.mjs, tests/balance.mjs, tests/rpg-engine.mjs validate all story metadata, unlocks, legacy migration, movement, positive healing and distinct four ultimates, hero-only and underbuilt early losses, 100 legitimate no-hero wins, and five survival maps. tests/rpg-browser.cjs validates real UI early and final-stage victories; tests/smoke-browser.cjs actual four viewport/biome/offline smoke; updater regression preserves old hero IDs/XP/HP and adds Kisa.

## Боевые контекстные команды и специализации

Нажатие на башню, площадку или героя открывает меню прямо над игровым полем; нажатие вне меню или «×» закрывает его. Площадка и герой остаются доступными, меню выбирает свободную сторону и прокручивает только свои параметры. Выбор переноса героя закрывает меню до нажатия целевой площадки. Команды не активируются на свайпе или совместимом синтетическом клике после переноса.

У каждой из восьми башен на II ранге два различных направления; следующий III ранг продолжает выбранное. Сравнение показывает фактические параметры движка до/после (урон до брони, интервалы в секундах, радиусы в игровых единицах, здоровье отряда и время возрождения после гибели, лечение). Стоимость и возврат при продаже также вычисляет движок. Старые башни II ранга могут продолжить прежний путь или выбрать новый при повышении; старые III ранга остаются неизменными. Существующие сохранения не конвертируются принудительно.

Новые рисунки специально созданных 16 башен, 10 бойцов с восемью анимационными кадрами у каждого и 12 эффектов хранятся в assets/ и полностью прекэшируются. Состояния героя, мира, карты и боевой лог не зависят от изображения.

Проверки: `node tests/tower-branches.mjs`; `TD_BASELINE=/path/to/previous/engine.mjs node tests/tower-preview.mjs`; `TD_ALTERNATE_BRANCH=1 node tests/balance.mjs`; `node tests/assets.mjs`. Реальные браузеры: `node tests/popup-input-browser.cjs` проверяет доверенный тап/перенос/отступление на Chrome и WebKit; `BASELINE_TD100=/path/to/old/game-fairy-kingdom node tests/branch-update-browser.cjs` проверяет обновление предыдущего кэша, сохранённые башни II/III, героев, медали, паузу и офлайн-восстановление. Реальная игра 1–3/100 проверяется через tests/rpg-browser.cjs.

### Точки сбора отрядов и ближняя схватка

Выберите казарму мечников/лучников/монахов, питомник или рощу, затем в её игровом меню «⚑ Точка сбора». Меню уступит место карте, пунктирный круг показывает допустимый радиус приказа; нажмите свободное место внутри круга. Флаг обозначает реальную базу одного отряда. Соседние башни и их флаги независимы; «↶ Сброс» возвращает бойца к обычному посту, «×» отменяет выбор без изменений. В бою бойцы бегут к приказанной позиции, а после боя возвращаются к ней; до начала волны приказ сохраняется, бойцы появятся у казармы и добегут сами. Точка сохраняется при переходе в следующую специализацию/ранг и в офлайн-сохранении.

Наземный обычный враг при телесном контакте с бойцом (в том числе лучником, магом или монахом) останавливается, выбирает одного оппонента и выполняет видимые фазы замаха, удара и восстановления. Урон привязан к фактическому событию удара; стрелы на расстоянии не удерживают тропу. Полёт и основные боссы имеют иммунитет к остановке, но могут наносить настоящий удар при контакте. После гибели или отхода противника враг продолжает путь. На экранных спрайтах читаемые стойки разделяют тела вокруг физической точки столкновения, не меняя расчёт расстояний или HP.

Проверки: `node tests/rally.mjs`, `node tests/close-combat.mjs`, оба варианта `tests/balance.mjs` (100 кампаний), `tests/rally-browser.cjs` (реальные Chrome/WebKit, выбор, отмена, офлайн, марш и сброс), `tests/clash-browser.cjs` (щитник, стрелок, маг, монах, остановка и фактический урон), `BASELINE_BRANCHES=/path/to/previous/game-fairy-kingdom node tests/rally-update-browser.cjs` (предыдущий кэш и сохранённые специализации).

### Разветвлённые карты и свободное строительство (layout V2)

Новый бой кампании использует одну из 100 авторских карт с 20 тактическими мотивами: реально 2–4 полных маршрута, отдельные входы, развилки, пересечения/слияния и несколько выходов. Враги сохраняют свой индекс маршрута и физически проходят по нему; каждый выход может повредить ворота. Открытые ранее уровни, сюжет, герои и очки опыта не изменены. Старые незавершённые бои автоматически сохраняют первоначальную однодорожную карту/координаты и баланс, без принудительного переноса башен; новое начало уровня использует V2. Выживание сохраняет собственные режимы.

Нажми свободную землю и выбери башню из контекстного меню над картой. Призрачная отметка до покупки не расходует золото и не сохраняет участок. Дороги, камни/уступы, близость к краям, постройки и реальные занятые бойцами участки недоступны. Башня появляется в выбранной допустимой точке; её можно выбрать нажатием на корпус, улучшить, продать, у казармы задать точку сбора. Несколько небольших ромбов — необязательные героические позиции; для приказа перемещения героя доступны остальные позиции. На свободной земле нет фиксированной сетки построек.

Ряд I мечника полностью обновлён отдельными согласованными оригинальными кадрами: единый шлем-котелок, синяя одежда и меч без щита во всех движениях и ударах; щитоносец остаётся отдельной специализацией. Новый сервис-воркер атомарно кэширует новый модуль карты и все кадры.

Проверки: `node tests/branching-layouts.mjs`, `node tests/multiroute-engine.mjs`, `node tests/layout-balance.mjs` (100 новых карт; три фиксированных лучника недостаточны на многих рубежах), `node tests/free-build-browser.cjs`, `node tests/layout-browser.cjs`, `node tests/layout-challenge-browser.cjs`, `BASELINE_LAYOUT_V1=/path/to/old/game-fairy-kingdom node tests/layout-update-browser.cjs` (реальные Chrome/WebKit и прежняя однодорожная карта). Старые механические сценарии используют явно наследуемую геометрию; новые проверки отдельно используют V2.

### Полноценные отряды по три бойца и свободный приказ герою

Все обычные здания, выпускающие бойцов (мечники, лучники, монахи, гончие и духи, включая обе их специализации), теперь выпускают **по три отдельных бойца** с небольшим интервалом. Каждый имеет собственный ID, здоровье, навыки атаки и отдельный слот; погибший боец восполняется в своём слоте после его собственного времени возрождения. При повышении ранга сохраняется численность, а у существующего отряда не возникает дубликатов. Ранее начатый бой с одним старым бойцом сохраняет его ID/HP и постепенно формирует оставшиеся слоты; параметры нового отдельного бойца сбалансированы для трёх, чтобы не превратить кампанию в автоматическую победу. Герои и особые временные призывы героев сохраняют прежний размер.

Тапните любое допустимое свободное место на карте (включая сохранённые старые однодорожные бои, новые карты и выживание), затем выберите любую открытую башню. На карте нет обязательных «плюсов» для строительства. Дороги, камни/уступы, края, занятые башнями и бойцами участки по-прежнему нельзя застраивать. Нажатие на свободное место позволяет также выбрать доступного героя, в том числе на дороге, где строительство запрещено. Выберите размещённого героя и «Переместить»; затем нажмите допустимую точку **в любой части карты**. Герой выполняет реальный марш, не телепортируется; если приказ отдан между волнами, он начнёт движение с новой волной. Обычные отряды сохраняют ограниченный локальный радиус точки сбора своего здания.

Регрессии: `TD_BASELINE=/path/to/previous/engine.mjs node tests/squads.mjs`, `node tests/squad-combat.mjs`, `TD_BASELINE=/path/to/previous/engine.mjs node tests/free-heroes.mjs`; `CHROMIUM_PATH=/path/to/chromium node tests/squad-browser.cjs` (четыре реальные viewport, пять групп по три, свободное строительство V1/V2, герои, улучшения и холодный офлайн); `BASELINE_SQUAD=/path/to/previous/game-fairy-kingdom CHROMIUM_PATH=/path/to/chromium node tests/squad-update-browser.cjs`.
