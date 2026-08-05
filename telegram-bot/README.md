# Telegram-бот затрат

Директор шлёт боту голосовое (или текст) — «оплатил за интернет 2500 сегодня» —
бот распознаёт речь, определяет сумму/категорию/дату, показывает превью с
кнопками подтверждения и пишет запись в «Финансы» (`entities/expense`,
`source: 'telegram'`).

Живёт отдельно от Next.js-приложения — это обычный Node/TS-скрипт с
long-polling (не нужен вебхук/HTTPS), но переиспользует код фронта напрямую
(`@/entities/expense`), поэтому пишет туда же, куда и веб-форма директора:
в моки, если `NEXT_PUBLIC_API_URL` не задан, либо в реальный бэкенд, если
задан — ничего не дублируется.

## Настройка

1. Скопировать `.env.local.example`-заполнение в `.env.local` (в корне
   репозитория, уже создан с плейсхолдерами) и заполнить:
   - `TELEGRAM_BOT_TOKEN` — создать бота у [@BotFather](https://t.me/BotFather),
     команда `/newbot`.
   - `TELEGRAM_DIRECTOR_ID` — узнать свой Telegram user id у
     [@userinfobot](https://t.me/userinfobot). Бот отвечает только этому id,
     остальным — молчит.
   - `OPENAI_API_KEY` — для распознавания речи (Whisper API,
     [platform.openai.com](https://platform.openai.com)). Стоимость — доли
     цента за голосовое такой длины, при этом объёме не имеет значения.
   - `ANTHROPIC_API_KEY` — для разбора текста на сумму/категорию/дату.
2. `npm install` (если ещё не делали — зависимости бота уже в общем
   `package.json`: `grammy`, `openai`, `@anthropic-ai/sdk`, `zod`, `dotenv`).

## Запуск

```bash
npm run bot
```

Работает независимо от `npm run dev` — можно гонять оба одновременно в двух
терминалах. Бот только читает/пишет `entities/expense`, никакие другие данные
не трогает.

## Как это устроено

1. `index.ts` — приём сообщений (grammy, long-polling), проверка
   `TELEGRAM_DIRECTOR_ID`, оркестрация шагов ниже.
2. `transcribe.ts` — голосовое (`.ogg`) → текст, OpenAI Whisper API.
3. `parseExpense.ts` — текст + список текущих категорий → структурированные
   поля (`amount`, `categoryId`/`categoryName`, `date`, `note`) через Claude
   (`output_config.format` + Zod-схема — гарантированно валидный JSON, не
   регекспарсинг).
4. `pendingStore.ts` — что бот предложил, но ещё не подтверждено (in-memory,
   бот однопользовательский — этого достаточно).
5. Подтверждение кнопкой → `addExpense()` (и `createExpenseCategory()`, если
   Claude не нашёл подходящую категорию и предложил новую) — те же функции
   `entities/expense/api/expenseApi.ts`, что использует веб-форма директора.

## Что осталось за рамками (сознательно, MVP)

- Категория создаётся сразу по кнопке «Всё верно», без отдельного шага
  «выбрать другую категорию» — если Claude ошибся с категорией, проще
  отменить и продиктовать точнее.
- Нет истории/логов вне самого Telegram-чата — вся история и так есть в
  ленте переписки с ботом и в `/director/finance`.

## Для бэкенда: подключение к docker-compose

Бот — часть этого репозитория (`telegram-bot/`), использует тот же
`package.json`/`node_modules`, что и сам фронт (зависимости уже добавлены:
`grammy`, `openai`, `@anthropic-ai/sdk`, `zod`, `dotenv`, `tsx`), и то же
`entities/expense`, поэтому проще всего собирать его из того же контекста
сборки, что и сервис `web`.

`telegram-bot/Dockerfile` уже готов — та же схема, что у `frontend/Dockerfile`
в основном репо (`node:22-alpine`, `npm ci`, копируем код, слой
`node_modules` живёт в отдельном volume). Разница только в команде запуска
(`npm run bot` вместо `npm run start`).

Пример сервиса для `docker-compose.yml` (контекст — та же папка, что и у
`web`, т.е. после того как этот фронт окажется на месте `./frontend` в
монорепо):

```yaml
  bot:
    build:
      context: ./frontend
      dockerfile: telegram-bot/Dockerfile
    restart: unless-stopped
    environment:
      # Внутри docker-сети бэкенд виден по имени сервиса, не по localhost.
      NEXT_PUBLIC_API_URL: ${NEXT_PUBLIC_API_URL:-http://api:8000/api/v1}
      TELEGRAM_BOT_TOKEN: ${TELEGRAM_BOT_TOKEN}
      TELEGRAM_DIRECTOR_ID: ${TELEGRAM_DIRECTOR_ID}
      OPENAI_API_KEY: ${OPENAI_API_KEY}
      ANTHROPIC_API_KEY: ${ANTHROPIC_API_KEY}
    volumes:
      - ./frontend:/app
      - bot_node_modules:/app/node_modules
    depends_on:
      - api

  # + добавить в volumes: верхнего уровня:
  #   bot_node_modules:
```

Сами значения токенов/ключей (`TELEGRAM_BOT_TOKEN`, `TELEGRAM_DIRECTOR_ID`,
`OPENAI_API_KEY`, `ANTHROPIC_API_KEY`) нужно положить в `.env` в корне
монорепо (туда же, откуда их читает сервис `api`) — `config.ts` бота сначала
пробует `.env.local` (для локального запуска `npm run bot` без Docker), но
если переменные уже есть в окружении процесса (как при `env_file`/
`environment` в compose), этого достаточно и без файла — код ничего менять
не требует.

Долго держать бота живым инстансом (не пересобирать заново на каждое
сообщение) — уже заложено: это long-polling процесс, а не разовый скрипт.
