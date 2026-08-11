/**
 * Прямое сообщение директору в Telegram, в обход отдельного бот-процесса
 * (telegram-bot/index.ts — тот только слушает входящие). Next.js сам читает
 * .env.local, те же TELEGRAM_BOT_TOKEN/TELEGRAM_DIRECTOR_ID, что и у бота.
 * Если переменные не заданы (например, локально без настроенного бота) —
 * молча пропускаем, не роняя основной флоу (чек-ин/фиксация опоздания должны
 * сохраниться в любом случае, даже если Telegram недоступен).
 */

export async function notifyDirector(text: string): Promise<void> {
	const token = process.env.TELEGRAM_BOT_TOKEN
	const chatId = process.env.TELEGRAM_DIRECTOR_ID

	if (!token || !chatId) return

	try {
		await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ chat_id: chatId, text }),
		})
	} catch (error) {
		console.error('notifyDirector: не удалось отправить сообщение', error)
	}
}
