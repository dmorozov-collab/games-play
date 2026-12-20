# Материалы для App Store — «Острова знаний» / Knowledge Islands

- ru.md, en-US.md — тексты страницы (название, подзаголовок, ключевые слова, промотекст, описание, «Что нового», ссылки, категории).
- app-privacy.md — ответы для анкеты «Конфиденциальность приложения» и про ATT.
- release-checklist.md — что сделать в App Store Connect владельцу аккаунта.
- screenshots/shots.mjs — скриншоты 6.9" (1320×2868) и 6.5" (1284×2778), RU и EN, 6 штук на набор. Снимать там, где доступны картинки островов (CloudFront), например на Mac:

```
cd islands-ios/store/screenshots && npm i playwright-core@1
python3 -m http.server 8765 --directory ../../.. &
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" node shots.mjs
# или без Chrome: npx playwright install chromium, тогда CHROME не задавать
```

Страницы политики и поддержки лежат в репозитории dmorozov-collab/dmorozov-collab.github.io, папка knowledge-islands/:
- https://dmorozov-collab.github.io/knowledge-islands/ru/privacy/ · /en/privacy/
- https://dmorozov-collab.github.io/knowledge-islands/ru/support/ · /en/support/

iPad не поддерживается (TARGETED_DEVICE_FAMILY = 1), скриншоты iPad не нужны.
