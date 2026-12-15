# TriCurrency

Офлайн-first PWA-конвертер RUB / VND / USD для iPhone и поездок во Вьетнам.

## Запуск локально

```bash
npm install
npm run dev
```

Production-проверка:

```bash
npm run build
npm run preview
```

## GitHub Pages

Публичная версия опубликована на [labiozzza.github.io/tri-currency](https://labiozzza.github.io/tri-currency/) из ветки `gh-pages`. Для следующих обновлений соберите проект и отправьте содержимое `dist` в эту ветку; относительные пути Vite уже настроены для URL проекта. В `.github/workflows/deploy-pages.yml` также есть готовый вариант автоматического деплоя через GitHub Actions, если для токена включён scope `workflow`.

## Офлайн-режим

Service Worker кэширует production-shell и статические ресурсы. Курсы, введённые суммы и настройки сохраняются в IndexedDB; localStorage используется как небольшой резерв. Если API недоступен, приложение продолжает работать на последнем корректном курсе.
