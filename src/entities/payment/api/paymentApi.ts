/**
 * API оплаты: моки или бэк.
 * Когда есть NEXT_PUBLIC_API_URL — все методы ходят на бэк.
 *
 * Пути:
 *   GET    /payments
 *   GET    /payments?studentId=&status=
 *   GET    /payments/:id
 *   GET    /payments/by-student/:studentId
 *   POST   /payments
 *   PATCH  /payments/:id
 *   DELETE /payments/:id
 *   POST   /payments/:id/records  — зафиксировать факт оплаты
 *
 * Контракт PATCH /payments/:id (директор меняет сумму/день/отсрочку):
 *   body: { amount?: number, paymentDay?: 1..28, nextPlannedDate?: YYYY-MM-DD, status?: ...,
 *           activeDeferral?: PaymentDeferral | null }
 *   если передан paymentDay без nextPlannedDate — бэк обязан пересчитать
 *   nextPlannedDate под новый день (и status от сегодня).
 *   activeDeferral: null снимает отсрочку; объект — ставит/заменяет её.
 *   ответ: полный PaymentFull
 *
 * Контракт POST /payments/:id/records:
 *   body: { amount, paidAt, method, recordedBy, note?, receiptUrl?, dueAmountHint? }
 *   receiptUrl — пока нет S3, фронт присылает локальный object URL выбранного файла
 *   (тот же приём, что для фото материалов урока в CreateLessonForm); когда будет
 *   хранилище, сюда нужно будет слать уже реальную загруженную ссылку.
 *   dueAmountHint — полная плановая сумма месяца на клиенте (resolveEffectivePaymentAmount);
 *   бэк использует её (или свой пересчёт по той же формуле), чтобы понять, закрывает ли
 *   сумма всех записей месяца долг целиком — если нет, это частичная оплата: status
 *   остаётся due/overdue, nextPlannedDate не двигается. Если сумма записей месяца >= due —
 *   пишет history, status=paid, двигает nextPlannedDate на след. месяц по paymentDay.
 *   ответ: полный PaymentFull
 */

import type {
	AddPaymentRecordInput,
	CreatePaymentInput,
	PaymentFull,
	PaymentRecord,
	PaymentStatus,
	UpdatePaymentInput,
} from '../model/types'
import { paymentsMock } from './mocks'

const API_BASE = process.env.NEXT_PUBLIC_API_URL

export type GetPaymentsParams = {
	studentId?: string
	status?: PaymentStatus
}

function todayValue(): string {
	const now = new Date()
	const y = now.getFullYear()
	const m = String(now.getMonth() + 1).padStart(2, '0')
	const d = String(now.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

/** Следующий месяц, день = paymentDay (1–28). */
function advancePlannedDate(fromDate: string, paymentDay: number): string {
	const [yearRaw, monthRaw] = fromDate.split('-')
	let year = Number(yearRaw)
	let month = Number(monthRaw) + 1

	if (month > 12) {
		month = 1
		year += 1
	}

	const day = Math.min(Math.max(paymentDay, 1), 28)
	return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

/**
 * Ставит paymentDay в год-месяц baseDate.
 * Если получившаяся дата уже в прошлом относительно сегодня — сдвигает на следующий месяц.
 */
function applyPaymentDayToSchedule(
	baseDate: string,
	paymentDay: number,
): string {
	const [yearRaw, monthRaw] = baseDate.split('-')
	const year = Number(yearRaw)
	const month = Number(monthRaw)
	const day = Math.min(Math.max(paymentDay, 1), 28)

	if (!Number.isInteger(year) || !Number.isInteger(month)) {
		return baseDate
	}

	let next = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
	const today = todayValue()

	if (next < today) {
		next = advancePlannedDate(next, day)
	}

	return next
}

/**
 * Статус относительно сегодня и nextPlannedDate.
 * hint = 'paid' сохраняем, пока дата ещё не наступила (месяц уже закрыт).
 */
function resolveStatus(
	nextPlannedDate: string,
	hint: PaymentStatus,
): PaymentStatus {
	const today = todayValue()

	if (today > nextPlannedDate) return 'overdue'
	if (today === nextPlannedDate) return hint === 'paid' ? 'paid' : 'due'
	return hint === 'paid' ? 'paid' : 'due'
}

function buildQuery(params: GetPaymentsParams): string {
	const search = new URLSearchParams()

	if (params.studentId) search.set('studentId', params.studentId)
	if (params.status) search.set('status', params.status)

	const query = search.toString()
	return query ? `?${query}` : ''
}

function filterPayments(params: GetPaymentsParams): PaymentFull[] {
	return paymentsMock.filter(item => {
		if (params.studentId && item.studentId !== params.studentId) return false
		if (params.status && item.status !== params.status) return false
		return true
	})
}

async function readJson<T>(response: Response): Promise<T> {
	return response.json() as Promise<T>
}

/** Пока нет NEXT_PUBLIC_API_URL — моки. Когда бэк готов — прописать URL в .env */

export async function getPayments(
	params: GetPaymentsParams = {},
): Promise<PaymentFull[]> {
	if (API_BASE) {
		const response = await fetch(
			`${API_BASE}/payments${buildQuery(params)}`,
			{ cache: 'no-store' },
		)

		if (!response.ok) {
			throw new Error('Не удалось загрузить оплаты')
		}

		return readJson(response)
	}

	return filterPayments(params)
}

export async function getPaymentById(
	id: string,
): Promise<PaymentFull | null> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/payments/${id}`, {
			cache: 'no-store',
		})

		if (response.status === 404) {
			return null
		}

		if (!response.ok) {
			throw new Error('Не удалось загрузить оплату')
		}

		return readJson(response)
	}

	return paymentsMock.find(item => item.id === id) ?? null
}

/** Срез для кабинета студента / профиля — один профиль на студента. */
export async function getPaymentByStudentId(
	studentId: string,
): Promise<PaymentFull | null> {
	if (API_BASE) {
		const response = await fetch(
			`${API_BASE}/payments/by-student/${studentId}`,
			{ cache: 'no-store' },
		)

		if (response.status === 404) {
			return null
		}

		if (!response.ok) {
			throw new Error('Не удалось загрузить оплату студента')
		}

		return readJson(response)
	}

	return paymentsMock.find(item => item.studentId === studentId) ?? null
}

export async function createPayment(
	input: CreatePaymentInput,
): Promise<PaymentFull> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/payments`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(input),
		})

		if (!response.ok) {
			throw new Error('Не удалось создать оплату')
		}

		return readJson(response)
	}

	const existing = paymentsMock.find(
		item => item.studentId === input.studentId,
	)

	if (existing) {
		throw new Error('У этого студента уже есть профиль оплаты')
	}

	const paymentDay = Math.min(Math.max(input.paymentDay, 1), 28)
	const payment: PaymentFull = {
		id: `pay-${Date.now()}`,
		studentId: input.studentId,
		amount: input.amount,
		followsGroupPrice: input.followsGroupPrice ?? true,
		tempAmount: input.tempAmount ?? null,
		tempUntilMonth: input.tempUntilMonth ?? null,
		paymentDay,
		nextPlannedDate: input.nextPlannedDate,
		status: resolveStatus(input.nextPlannedDate, 'due'),
		history: [],
		activeDeferral: null,
		schedule: null,
	}

	paymentsMock.push(payment)
	return payment
}

export async function updatePayment(
	id: string,
	input: UpdatePaymentInput,
): Promise<PaymentFull | null> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/payments/${id}`, {
			method: 'PATCH',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(input),
		})

		if (response.status === 404) {
			return null
		}

		if (!response.ok) {
			throw new Error('Не удалось обновить оплату')
		}

		return readJson(response)
	}

	const index = paymentsMock.findIndex(item => item.id === id)

	if (index === -1) {
		return null
	}

	const previous = paymentsMock[index]
	const paymentDay =
		input.paymentDay !== undefined
			? Math.min(Math.max(input.paymentDay, 1), 28)
			: previous.paymentDay

	const paymentDayChanged =
		input.paymentDay !== undefined && paymentDay !== previous.paymentDay

	let nextPlannedDate = previous.nextPlannedDate

	if (input.nextPlannedDate !== undefined) {
		nextPlannedDate = input.nextPlannedDate
	} else if (paymentDayChanged) {
		nextPlannedDate = applyPaymentDayToSchedule(
			previous.nextPlannedDate,
			paymentDay,
		)
	}

	const statusHint = input.status ?? previous.status

	const updated: PaymentFull = {
		...previous,
		...input,
		amount: input.amount !== undefined ? input.amount : previous.amount,
		paymentDay,
		nextPlannedDate,
		status: resolveStatus(nextPlannedDate, statusHint),
	}

	paymentsMock[index] = updated
	return updated
}

export async function deletePayment(id: string): Promise<boolean> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/payments/${id}`, {
			method: 'DELETE',
		})

		if (response.status === 404) {
			return false
		}

		if (!response.ok) {
			throw new Error('Не удалось удалить оплату')
		}

		return true
	}

	const index = paymentsMock.findIndex(item => item.id === id)

	if (index === -1) {
		return false
	}

	paymentsMock.splice(index, 1)
	return true
}

/**
 * Директор/менеджер фиксирует факт оплаты.
 * Пишет в history, ставит paid, двигает nextPlannedDate на следующий месяц.
 */
export async function addPaymentRecord(
	id: string,
	input: AddPaymentRecordInput,
): Promise<PaymentFull | null> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/payments/${id}/records`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(input),
		})

		if (response.status === 404) {
			return null
		}

		if (!response.ok) {
			throw new Error('Не удалось зафиксировать оплату')
		}

		return readJson(response)
	}

	const index = paymentsMock.findIndex(item => item.id === id)

	if (index === -1) {
		return null
	}

	const previous = paymentsMock[index]
	const record: PaymentRecord = {
		id: `${previous.id}-rec-${Date.now()}`,
		amount: input.amount,
		paidAt: input.paidAt,
		method: input.method,
		recordedBy: input.recordedBy,
		note: input.note?.trim() ? input.note.trim() : null,
		receiptUrl: input.receiptUrl?.trim() ? input.receiptUrl.trim() : null,
	}

	const recordMonth = record.paidAt.slice(0, 7)
	const paidThisMonth =
		previous.history
			.filter(existing => existing.paidAt.slice(0, 7) === recordMonth)
			.reduce((sum, existing) => sum + existing.amount, 0) + record.amount
	const dueAmount = input.dueAmountHint ?? record.amount
	const monthFullyPaid = paidThisMonth >= dueAmount

	const updated: PaymentFull = {
		...previous,
		status: monthFullyPaid
			? 'paid'
			: resolveStatus(previous.nextPlannedDate, 'due'),
		nextPlannedDate: monthFullyPaid
			? advancePlannedDate(previous.nextPlannedDate, previous.paymentDay)
			: previous.nextPlannedDate,
		history: [...previous.history, record],
	}

	paymentsMock[index] = updated
	return updated
}
