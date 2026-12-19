# n8n-nodes-krisha

Кастомная нода для **n8n** для работы с API **Krisha.kz** и интеграции с Android-приложением **Krisha Lite** (мониторинг новых объявлений по сохранённым поискам и падения цен с уведомлениями в **Mattermost**).

## Возможности ноды `Krisha.kz`

- **Advert**:
  - `Search Adverts` — поиск квартир/домов с фильтрами (город, категория, комнаты, цена, от хозяина, выделенная область полигоном `mapAreaPolygon`).
  - `Get Advert Details` — полные данные и актуальная цена объявления.
  - `Get Advert Phones` — телефоны продавца.
  - `Get Advert Params` — структурированные характеристики.
  - `Get Related Adverts` — похожие объявления.
- **Map & Complexes**:
  - `Search Map Clusters` — кластеры и цены по области карты (geohash).
  - `Get Complexes List` — список ЖК региона.
- **Watchlist Monitor**:
  - `Add / Update From Krisha Lite Webhook` — принимает из приложения Krisha Lite расшаренное объявление (`type: "advert"`) или поиск (`type: "search"`) и сохраняет в постоянное состояние workflow (`getWorkflowStaticData`).
  - `Check Updates (New Adverts & Price Drops)` — проверяет все отслеживаемые поиски на **новые объявления** и все отслеживаемые объявления на **снижение цены**, формируя готовый Markdown (`mattermostText`).
  - `List Watchlist` / `Remove Watch Item` — просмотр и удаление элементов отслеживания.

## Установка в n8n

В n8n (при `N8N_UNVERIFIED_PACKAGES_ENABLED=true`):
1. Откройте **Settings → Community Nodes → Install**.
2. Укажите `github:darakcheeff/n8n-nodes-krisha` (или соберите локально `npm install && npm run build`).
3. Импортируйте готовый workflow из [`workflows/krisha_mattermost_monitor.json`](workflows/krisha_mattermost_monitor.json).
4. В ноде **Mattermost: Отправить уведомление** укажите `YOUR_MATTERMOST_BOT_TOKEN` и `YOUR_CHANNEL_ID` (или замените на встроенную ноду Mattermost с вашими credentials).
5. Активируйте workflow — webhook станет доступен по адресу `https://<ваш-n8n>/webhook/krisha-watch`.

## Настройка в приложении Krisha Lite

1. Вкладка **Кабинет → Настройки → Интеграция с n8n** — укажите Webhook URL (по умолчанию `https://n8n.ansy.us/webhook/krisha-watch`).
2. Нажмите **«🔔 В n8n»** в карточке любого объявления (следить за падением цены) или в сохранённом поиске / на экране поиска (следить за новыми объявлениями).
