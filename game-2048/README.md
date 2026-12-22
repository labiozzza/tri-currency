# 2048

Самостоятельная PWA с полем 4×4 и пиксельным котиком. Игра, рекорд, тема и выбор звука сохраняются на устройстве. Звук выключен по умолчанию и создаётся через Web Audio после жеста пользователя.

## Запуск

`npm run build`, затем `npm run preview`. Локальный адрес — http://127.0.0.1:42862/2048/. Клавиши стрелок, WASD и свайпы управляют плитками. Кнопка с вопросом открывает правила.

## Проверки

`npm test` проверяет механику и траектории. Для `npm run test:browser` нужен запущенный preview, Google Chrome и Playwright из родительского проекта. Переменная `TEST_URL` задаёт адрес preview, а `EVIDENCE_DIR` — каталог скриншотов. `node tests/capture.mjs` записывает видео.

`?debug` на localhost показывает измеренные опоры котика. Публичная сборка не показывает отладочные линии.

## Публикация

`npm run build` создаёт `dist/`. Manifest и service worker используют относительные пути. Версия кэша зависит от содержимого сборки и очищает только старые кэши этой игры.

### Сложность
- Обычная: 4×4, цель 2048. Существующая игра и рекорд переносятся без перезапуска.
- Супер: 5×5, цель 4096.
- Гипер: 6×6, цель 8192. Каждый пятый успешный ход новая плитка может замёрзнуть на три следующих успешных хода. Лёд виден по синей плитке и счётчику ❄: такая плитка остаётся на месте и не объединяется, пока не оттает. Если только лёд временно блокирует все ходы, следующий свайп уменьшает его счётчик без начисления очков и без появления новой плитки.
- Во всех режимах каждый новый номер (включая первоначальные) — 2 с вероятностью 90% или 4 с вероятностью 10%. Партии и рекорды живут отдельно; переключение режимов не сбрасывает игру.

Дополнительная проверка всех режимов в Chrome: `TEST_URL=http://127.0.0.1:42876/2048/ node tests/modes-browser.mjs` (после сборки и запуска preview на 42876).

### Centered one-screen board
The board is centered in the usable safe-area viewport, independently of the number of controls above or below it. Short landscape uses a side panel; extremely narrow landscape prioritizes a full-size board with vertical centering. `node tests/center-browser.mjs` (optionally `TEST_URL=…`) checks actual Chrome bounding boxes, safe-area asymmetry, no overflow, and continued play after freeze/offline reopen.
