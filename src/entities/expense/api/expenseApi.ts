/**
 * API затрат компании.
 * Когда есть NEXT_PUBLIC_API_URL:
 *   GET  /expense-categories
 *   POST /expense-categories
 *   GET  /expenses?month=YYYY-MM
 *   POST /expenses            body: CreateExpenseRecordInput (source по умолчанию 'manual';
 *                              Telegram-бот, когда будет подключён, будет слать сюда же с
 *                              source: 'telegram')
 */

import type {
	CreateExpenseCategoryInput,
	CreateExpenseRecordInput,
	ExpenseCategoryFull,
	ExpenseRecordFull,
} from '../model/types'
import { expenseCategoriesMock, expenseRecordsMock } from './mocks'

const API_BASE = process.env.NEXT_PUBLIC_API_URL

async function readJson<T>(response: Response): Promise<T> {
	return response.json() as Promise<T>
}

export async function getExpenseCategories(): Promise<ExpenseCategoryFull[]> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/expense-categories`, {
			cache: 'no-store',
		})
		if (!response.ok) throw new Error('Не удалось загрузить категории')
		return readJson(response)
	}

	return [...expenseCategoriesMock].sort((a, b) =>
		a.name.localeCompare(b.name, 'ru'),
	)
}

export async function createExpenseCategory(
	input: CreateExpenseCategoryInput,
): Promise<ExpenseCategoryFull> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/expense-categories`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(input),
		})
		if (response.status === 409) {
			throw new Error('Такая категория уже есть')
		}
		if (!response.ok) throw new Error('Не удалось создать категорию')
		return readJson(response)
	}

	const name = input.name.trim()
	if (!name) throw new Error('Укажите название категории')

	const exists = expenseCategoriesMock.some(
		item => item.name.toLowerCase() === name.toLowerCase(),
	)
	if (exists) throw new Error('Такая категория уже есть')

	const category: ExpenseCategoryFull = {
		id: `expense-cat-${Date.now()}`,
		name,
	}
	expenseCategoriesMock.push(category)
	return category
}

export type GetExpensesParams = {
	/** YYYY-MM — фильтр по месяцу */
	month?: string
	employeeId?: string
}

function monthPrefix(date: string): string {
	return date.slice(0, 7)
}

export async function getExpenses(
	params: GetExpensesParams = {},
): Promise<ExpenseRecordFull[]> {
	let results: ExpenseRecordFull[]

	if (API_BASE) {
		const search = new URLSearchParams()
		if (params.month) search.set('month', params.month)
		if (params.employeeId) search.set('employeeId', params.employeeId)
		const query = search.toString()

		const response = await fetch(
			`${API_BASE}/expenses${query ? `?${query}` : ''}`,
			{ cache: 'no-store' },
		)
		if (!response.ok) throw new Error('Не удалось загрузить затраты')
		results = await readJson(response)
	} else {
		results = params.month
			? expenseRecordsMock.filter(item => monthPrefix(item.date) === params.month)
			: expenseRecordsMock
	}

	// employeeId фильтруем и на клиенте — бэк пока не гарантированно фильтрует сам.
	if (params.employeeId) {
		results = results.filter(item => item.employeeId === params.employeeId)
	}

	return [...results].sort((a, b) => b.date.localeCompare(a.date))
}

export async function addExpense(
	input: CreateExpenseRecordInput,
): Promise<ExpenseRecordFull> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/expenses`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(input),
		})
		if (!response.ok) throw new Error('Не удалось зафиксировать затрату')
		return readJson(response)
	}

	const record: ExpenseRecordFull = {
		id: `expense-${Date.now()}`,
		categoryId: input.categoryId,
		categoryLabel: input.categoryLabel,
		amount: input.amount,
		date: input.date,
		note: input.note?.trim() ? input.note.trim() : null,
		recordedBy: input.recordedBy,
		source: input.source ?? 'manual',
		createdAt: input.date,
		employeeId: input.employeeId ?? null,
		employeeName: input.employeeName ?? null,
	}
	expenseRecordsMock.push(record)
	return record
}

export async function deleteExpense(id: string): Promise<boolean> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/expenses/${id}`, {
			method: 'DELETE',
		})
		if (response.status === 404) return false
		if (!response.ok) throw new Error('Не удалось удалить затрату')
		return true
	}

	const index = expenseRecordsMock.findIndex(item => item.id === id)
	if (index === -1) return false
	expenseRecordsMock.splice(index, 1)
	return true
}
