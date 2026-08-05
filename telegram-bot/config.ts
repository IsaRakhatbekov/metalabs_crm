import { config } from 'dotenv'

/**
 * Отдельный процесс, не часть Next.js — env читаем сами через dotenv.
 * dotenv/config по умолчанию ищет файл .env, а секреты лежат в .env.local
 * (как у Next.js) — путь нужно указать явно.
 */
config({ path: '.env.local' })
function required(name: string): string {
	const value = process.env[name]
	if (!value) {
		throw new Error(`Не задана переменная окружения ${name} (см. telegram-bot/README.md)`)
	}
	return value
}

export const TELEGRAM_BOT_TOKEN = required('TELEGRAM_BOT_TOKEN')
export const OPENAI_API_KEY = required('OPENAI_API_KEY')
export const ANTHROPIC_API_KEY = required('ANTHROPIC_API_KEY')

/** Telegram user id директора — единственный, кому бот отвечает. Узнать свой id: @userinfobot. */
export const DIRECTOR_TELEGRAM_ID = Number(required('TELEGRAM_DIRECTOR_ID'))

/**
 * id в сущности User (entities/user), от чьего имени пишутся затраты —
 * ровно то же поле recordedBy, что и у ручной фиксации через веб-форму директора.
 */
export const DIRECTOR_USER_ID = process.env.DIRECTOR_USER_ID ?? 'auth-director'
