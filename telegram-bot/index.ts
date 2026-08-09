/**
 * Импортируется первым: читает .env.local синхронно (dotenv), до того как
 * любой другой модуль (например expenseApi.ts) успеет прочитать process.env
 * на верхнем уровне своего файла — иначе он навсегда закэширует undefined.
 */
import { DIRECTOR_TELEGRAM_ID, DIRECTOR_USER_ID, TELEGRAM_BOT_TOKEN } from './config'
import { Bot, InlineKeyboard } from 'grammy'
/**
 * Импорт напрямую из api/*Api.ts, в обход публичных индексов entities/employee и
 * entities/expense: те индексы заодно реэкспортируют серверные экшены ('use server',
 * тянут next/headers) и UI/.scss — всё это ломается в обычном Node-процессе (не Next.js).
 * *Api.ts сами по себе фреймворк-агностичны, ровно то, что нужно боту.
 */

import {
	addEmployeeAdvance,
	addEmployeePiecePayment,
	getEmployees,
} from '@/entities/employee/api/employeeApi'
import type { EmployeeFull } from '@/entities/employee/model/types'
import { addExpense, createExpenseCategory, getExpenseCategories } from '@/entities/expense/api/expenseApi'
import { clearPending, getPending, setPending, type PendingAction } from './pendingStore'
import { extractDirectorMessage } from './parseExpense'
import { transcribeVoice } from './transcribe'

function todayValue(): string {
	const now = new Date()
	const y = now.getFullYear()
	const m = String(now.getMonth() + 1).padStart(2, '0')
	const d = String(now.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

function formatMoney(amount: number): string {
	return `${amount.toLocaleString('ru-RU')} сом`
}

function summaryText(action: PendingAction): string {
	if (action.kind === 'advance') {
		return (
			`${formatMoney(action.amount)} · Аванс · ${action.employeeName} · ${action.date}` +
			(action.note ? `\n${action.note}` : '')
		)
	}

	if (action.kind === 'piece-payment') {
		return (
			`${formatMoney(action.amount)} · Сдельная выплата · ${action.employeeName} · ${action.date}` +
			(action.note ? `\n${action.note}` : '')
		)
	}

	return (
		`${formatMoney(action.amount)} · ${action.categoryLabel} · ${action.date}` +
		(action.employeeName ? `\nСотрудник: ${action.employeeName}` : '') +
		(action.note ? `\n${action.note}` : '') +
		(action.categoryId === null ? '\n(новая категория)' : '')
	)
}

const bot = new Bot(TELEGRAM_BOT_TOKEN)

/** Единственный, кому бот вообще отвечает — директор. */
bot.use(async (ctx, next) => {
	if (ctx.from?.id !== DIRECTOR_TELEGRAM_ID) return
	await next()
})

async function handleTranscript(chatId: number, transcript: string, replyFn: (text: string, keyboard?: InlineKeyboard) => Promise<unknown>) {
	const [categories, employees] = await Promise.all([
		getExpenseCategories(),
		getEmployees({ status: 'active' }),
	])

	const result = await extractDirectorMessage(transcript, categories, employees, todayValue())
	const matchedEmployee: EmployeeFull | null = result.employeeId
		? (employees.find(e => e.id === result.employeeId) ?? null)
		: null

	if (result.intent === 'advance') {
		if (!matchedEmployee) {
			await replyFn(
				'Не удалось: не распознан сотрудник\n\nДобавьте аванс вручную на карточке сотрудника в CRM, или продиктуйте ещё раз с именем.',
			)
			return
		}

		const action: PendingAction = {
			kind: 'advance',
			amount: result.amount,
			date: result.date,
			note: result.note,
			employeeId: matchedEmployee.id,
			employeeName: matchedEmployee.fullName,
		}
		setPending(chatId, action)

		const keyboard = new InlineKeyboard()
			.text('✅ Всё верно', 'confirm')
			.text('❌ Отмена', 'cancel')

		await replyFn(`Аванс:\n${summaryText(action)}\n\nВсё верно?`, keyboard)
		return
	}

	if (result.intent === 'piece-payment') {
		if (!matchedEmployee) {
			await replyFn(
				'Не удалось: не распознан сотрудник\n\nБот не создаёт новых сотрудников — добавьте выплату вручную на карточке сотрудника в CRM, или продиктуйте ещё раз с именем уже заведённого сотрудника.',
			)
			return
		}

		const action: PendingAction = {
			kind: 'piece-payment',
			amount: result.amount,
			date: result.date,
			note: result.note,
			employeeId: matchedEmployee.id,
			employeeName: matchedEmployee.fullName,
		}
		setPending(chatId, action)

		const keyboard = new InlineKeyboard()
			.text('✅ Всё верно', 'confirm')
			.text('❌ Отмена', 'cancel')

		await replyFn(`Сдельная выплата:\n${summaryText(action)}\n\nВсё верно?`, keyboard)
		return
	}

	const existingCategory = result.categoryId
		? categories.find(c => c.id === result.categoryId)
		: null

	const action: PendingAction = {
		kind: 'expense',
		amount: result.amount,
		date: result.date,
		note: result.note,
		categoryId: existingCategory ? existingCategory.id : null,
		categoryLabel: existingCategory ? existingCategory.name : result.categoryName,
		employeeId: matchedEmployee ? matchedEmployee.id : null,
		employeeName: matchedEmployee ? matchedEmployee.fullName : null,
	}
	setPending(chatId, action)

	const keyboard = new InlineKeyboard()
		.text('✅ Всё верно', 'confirm')
		.text('❌ Отмена', 'cancel')

	await replyFn(`Затрата:\n${summaryText(action)}\n\nВсё верно?`, keyboard)
}

bot.on('message:voice', async ctx => {
	const processing = await ctx.reply('Секунду, распознаю голосовое…')
	try {
		const file = await ctx.getFile()
		const url = `https://api.telegram.org/file/bot${TELEGRAM_BOT_TOKEN}/${file.file_path}`
		const response = await fetch(url)
		const audio = Buffer.from(await response.arrayBuffer())

		const transcript = await transcribeVoice(audio)
		await handleTranscript(ctx.chat.id, transcript, (text, keyboard) =>
			ctx.reply(text, keyboard ? { reply_markup: keyboard } : undefined),
		)
	} catch (error) {
		await ctx.reply(
			`Не получилось: ${error instanceof Error ? error.message : 'неизвестная ошибка'}`,
		)
	} finally {
		await ctx.api.deleteMessage(processing.chat.id, processing.message_id).catch(() => {})
	}
})

bot.on('message:text', async ctx => {
	try {
		await handleTranscript(ctx.chat.id, ctx.message.text, (text, keyboard) =>
			ctx.reply(text, keyboard ? { reply_markup: keyboard } : undefined),
		)
	} catch (error) {
		await ctx.reply(
			`Не получилось: ${error instanceof Error ? error.message : 'неизвестная ошибка'}`,
		)
	}
})

bot.callbackQuery('confirm', async ctx => {
	const action = getPending(ctx.chat!.id)
	await ctx.answerCallbackQuery()
	if (!action) {
		await ctx.editMessageText('Уже неактуально — начните заново голосовым или текстом.')
		return
	}

	try {
		if (action.kind === 'advance') {
			const updated = await addEmployeeAdvance(action.employeeId, {
				amount: action.amount,
				issuedAt: action.date,
				note: action.note || undefined,
				source: 'telegram',
			})
			if (!updated) throw new Error('Сотрудник не найден')

			clearPending(ctx.chat!.id)
			await ctx.editMessageText(
				`Готово ✅\nАванс: ${formatMoney(action.amount)} · ${action.employeeName} · ${action.date}`,
			)
			return
		}

		if (action.kind === 'piece-payment') {
			const updated = await addEmployeePiecePayment(action.employeeId, {
				amount: action.amount,
				paidAt: action.date,
				note: action.note || undefined,
				source: 'telegram',
			})
			if (!updated) throw new Error('Сотрудник не найден')

			clearPending(ctx.chat!.id)
			await ctx.editMessageText(
				`Готово ✅\nСдельная выплата: ${formatMoney(action.amount)} · ${action.employeeName} · ${action.date}`,
			)
			return
		}

		let categoryId = action.categoryId
		let categoryLabel = action.categoryLabel
		if (!categoryId) {
			const created = await createExpenseCategory({ name: action.categoryLabel })
			categoryId = created.id
			categoryLabel = created.name
		}

		await addExpense({
			categoryId,
			categoryLabel,
			amount: action.amount,
			date: action.date,
			note: action.note || null,
			recordedBy: DIRECTOR_USER_ID,
			source: 'telegram',
			employeeId: action.employeeId,
			employeeName: action.employeeName,
		})

		clearPending(ctx.chat!.id)
		await ctx.editMessageText(`Готово ✅\n${formatMoney(action.amount)} · ${categoryLabel} · ${action.date}`)
	} catch (error) {
		await ctx.editMessageText(
			`Не удалось сохранить: ${error instanceof Error ? error.message : 'неизвестная ошибка'}`,
		)
	}
})

bot.callbackQuery('cancel', async ctx => {
	clearPending(ctx.chat!.id)
	await ctx.answerCallbackQuery()
	await ctx.editMessageText('Отменено.')
})

bot.catch(error => {
	console.error('Telegram bot error:', error)
})

console.log('MetaLabs expense bot: запущен, слушаю голосовые и сообщения…')
bot.start()
