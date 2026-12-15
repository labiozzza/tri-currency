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

В репозитории включите `Settings → Pages → Source: GitHub Actions`, затем отправьте ветку `main`. Workflow `.github/workflows/deploy-pages.yml` соберёт `dist` и опубликует его автоматически. Относительные пути в Vite уже настроены для URL проекта с именем репозитория.

## Офлайн-режим

Service Worker кэширует production-shell и статические ресурсы. Курсы, введённые суммы и настройки сохраняются в IndexedDB; localStorage используется как небольшой резерв. Если API недоступен, приложение продолжает работать на последнем корректном курсе.
