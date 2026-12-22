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

50 рубежей, пять глав по десять. Победа открывает следующий рубеж; карта позволяет повторить пройденное. Восстанавливается текущая волна, площадки, золото и фаза персонажей, а не только номер уровня. Поставьте башню на свободный знак «+», начните волну, проверьте радиус и приоритет. Наземный страж удерживает отдельную цель, гончая быстро перехватывает на расстоянии, дух работает и против летучих врагов. Солнечный луч бьёт одну бронированную цель, кристалл даёт замедление группы, стрелки особенно полезны против мышей. Палитра ограничена на части площадок сюжетных глав. У Кисы лунная печать открывается в начале Чащи: коснитесь площадки, затем кнопки «Киса» во время волны. Умение защищает союзников и замедляет наземных врагов; не нужно для прохождения.

## Устройство

- `campaign.mjs`: простые массивы глав и рубежей. Путь задаётся полилинией из точек `[x,y]` в мире `600×640`; `pads` — точки строительства с уникальным `id`, координатами и необязательным `allowed` (массив идентификаторов). Волна — группы `{type,count,every,delay?}`, секунды между появлениями, порядок групп фиксирован. Уровень задаёт начальные `gold/lives`, сценарий и масштаб угрозы. Номера, маршруты и данные не зависят от графики.
- `engine.mjs`: чистая модель, 60 шагов/сек (целое число тиков), независима от DOM, FPS, звука и картинок. Состояния `ready/wave/won/lost`, общеупотребимый контракт `newGame(index), buy, upgrade, sell, target, startWave, step, summonKisa, restore`. Методы изменяют переданное состояние; сериализация обычным JSON. Три приоритета: `first/strong/last`. Имена визуальной геометрии совпадают с идентификаторами игровых сущностей.
- `ui.mjs` управляет вводом, сохранением, картой и звуком; `render.mjs` рисует одно Canvas-поле, а не симулирует бой.
- `assets/art.json` привязывает изображения к фонам, башням, юнитам и эффектам. Запись — относительный путь, либо `{file,anchor:[x,y],states:{idle:[…],walk:[…],attack:[…]}}`. Координаты якоря нормализованы (0–1), обычно центр ступней. Состояния могут ссылаться на отдельные файлы или на обрезки `{file,rect:[x,y,w,h]}` спрайтлиста. Киса: покадровые изображения празднования, ходьбы, действия и покоя; сцена использует собственно действие. Страж и гоблин имеют по 4 кадра шага и по 2 кадра атаки/поражения; остальные позы дополняют покачивание и разворот. Эти эффекты не меняют игровую коллизию. Исходные иллюстрации сгенерированы в ImageGen; `pack-art.py` выполняет только оптимизацию и сборку атласов из одобренного исходного пакета.
- `assets/audio.json` описывает музыку главы и 10 событий. Аудио запускается после первого жеста, отдельно включаются музыка и эффекты. `tools-audio.py` генерирует оригинальные стереофонические композиции и звуковые эффекты из собственных гармоний, огибающих, физически вдохновлённого тона и инструментальных шумов. Без сторонних записей и runtime генерации. NumPy/FFmpeg нужны разработчику только для пересборки звуковых файлов.
- `node tests/balance.mjs` проходит 50/50 уровней детерминированной стратегией, проверяет поражение без защиты, восстановление той же симуляции, механику спавна и Кисы. Это проверка разрешимости, не доказательство удобства каждого уровня для новичков.
- `PLAYWRIGHT_MODULE=/path/to/playwright node tests/smoke-browser.cjs` проверяет Chrome и реальные клики по полю/кнопкам. `GAME_URL` задаёт адрес, `ARTIFACTS` каталог кадров. Отдельная визуальная проверка требуется при изменении спрайтов или оформления.

Новый уровень = запись кампании + путь/волны + проверка баланса. Новый тип — запись с числовой механикой в движке и соответствующий ключ изображений; очистка кэша или SDK не нужны.

## Immersive game UI / RPG and survival update

- Full-screen title, campaign trail, battlefield HUD, contextual pad actions and warrior barracks. Portrait / landscape share one deterministic simulation; the rendered world uses a single continuous biome background.
- Three named starter classes (Руна, Тис, Ива), up to three deployments per battle, up to twelve persistent roster members, experience and three independent skill ranks. Deploy from the pad panel (a hero may share one tower pad). Earn XP as a deployed warrior by surviving waves; renown recruits new warriors.
- Five survival stages, each with its own ordinary/hard records; each endlessly generates progressively more difficult waves. Campaign and survival keep separate run saves. Confirm switching to a different active arena or campaign level; accumulated medals, roster and records are not wiped.
- Real 60 Hz windup, release, flight, impact and recovery events (not cosmetic health drains); hit sparks and damage text align with actual HP reduction. Original arrow/magic tracks preserved, redesigned organic UI and melee audio.
- Existing `fairy-kingdom-save-v1` is retained; old runs get a validated campaign-mode metadata migration without new rewards for old completed waves. Atomic localStorage stores both mode sessions and ledger; idempotent rewards prevent duplicate XP or renown after reload. All art/audio/assets/module bytes are hash-validated before service worker activation.
- Validation: `node tests/balance.mjs` (50 old campaign maps with no RPG advantage), `node tests/rpg-engine.mjs` (exact strike/HP and save, roster and all 5 survival maps), `node precache.mjs` before local browser tests and release. Browser test requires a localhost/HTTPS static root and Playwright with actual Chrome.

Browser regression: `GAME_URL=http://127.0.0.1:43060/game-fairy-kingdom/ PLAYWRIGHT_MODULE=playwright node tests/rpg-browser.cjs` exercises actual UI campaigns, roster progression, survival, pause and offline. `BASELINE_DIR=/path/to/old/game-fairy-kingdom node tests/cache-migration-browser.cjs` verifies stale CDN rejection and exact old live save migration in private Chrome. `node tests/assets.mjs` validates every referenced frame, audio and manifest digest. See AUDIO-PROVENANCE.md and render-foley.py for source foley.

### Safe update recovery

If a cached or home-screen copy still shows the older game, open `/fairy-kingdom/update.html` with internet access. The updater is a distinct path deliberately absent from older caches; it requests the current network-only `update-release.json` (publish this alongside runtime assets), registers the same worker scope with `updateViaCache: none`, checks the active worker version and complete validated cache, and only then offers a manual return to the game. It never clears storage, unregisters the worker or reloads another game page. The visible version badge on the home menu identifies the active cache. Standalone iOS home-screen apps may use a separate storage container from Safari; physical iPhone behavior is not inferred from WebKit emulation.

Regression: `BASELINE_V1=/path/to/v1 BASELINE_RPG=/path/to/rpg node tests/update-browser.cjs` tests real Chrome and WebKit old saves, stale candidate rejection, verified update, manual offline open and continuation.
