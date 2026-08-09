'use server'

import { revalidatePath } from 'next/cache'
import { getEmployeeById } from '@/entities/employee'
/** getCurrentUser — напрямую из api/, не из барреля entities/user: см. комментарий в самом файле. */
import { getCurrentUser } from '@/entities/user/api/getCurrentUser'
import {
	addExpense,
	createExpenseCategory,
	deleteExpense,
	getExpenseCategories,
} from './expenseApi'

const NEW_CATEGORY = '__new__'

export type ExpenseActionResult =
	| { ok: true }
	| { ok: false; error: string }

export async function createExpenseCategoryAction(input: {
	name: string
}): Promise<ExpenseActionResult> {
	const reviewer = await getCurrentUser()
	if (!reviewer || reviewer.role !== 'director') {
		return { ok: false, error: 'Нет доступа' }
	}

	const name = input.name.trim()
	if (!name) {
		return { ok: false, error: 'Укажите название категории' }
	}

	try {
		await createExpenseCategory({ name })
		revalidatePath('/director/finance')
		return { ok: true }
	} catch (error) {
		const message =
			error instanceof Error ? error.message : 'Не удалось создать категорию'
		return { ok: false, error: message }
	}
}

export async function addExpenseAction(input: {
	/** id существующей категории, либо '__new__' вместе с newCategoryName */
	categoryId: string
	newCategoryName?: string
	amount: number
	date: string
	note?: string | null
	/** Необязательная привязка к сотруднику (обычно для категории «Зарплаты») */
	employeeId?: string
}): Promise<ExpenseActionResult> {
	const reviewer = await getCurrentUser()
	if (!reviewer || reviewer.role !== 'director') {
		return { ok: false, error: 'Нет доступа' }
	}

	if (!Number.isFinite(input.amount) || input.amount <= 0) {
		return { ok: false, error: 'Сумма должна быть больше 0' }
	}

	if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) {
		return { ok: false, error: 'Укажите дату' }
	}

	try {
		let categoryId = input.categoryId
		let categoryLabel = ''

		if (categoryId === NEW_CATEGORY) {
			const name = (input.newCategoryName ?? '').trim()
			if (!name) {
				return { ok: false, error: 'Укажите название категории' }
			}
			const created = await createExpenseCategory({ name })
			categoryId = created.id
			categoryLabel = created.name
		} else {
			const categories = await getExpenseCategories()
			const category = categories.find(item => item.id === categoryId)
			if (!category) {
				return { ok: false, error: 'Выберите категорию' }
			}
			categoryLabel = category.name
		}

		let employeeName: string | null = null
		if (input.employeeId) {
			const employee = await getEmployeeById(input.employeeId)
			if (!employee) {
				return { ok: false, error: 'Сотрудник не найден' }
			}
			employeeName = employee.fullName
		}

		await addExpense({
			categoryId,
			categoryLabel,
			amount: input.amount,
			date: input.date,
			note: input.note,
			recordedBy: reviewer.id,
			source: 'manual',
			employeeId: input.employeeId ?? null,
			employeeName,
		})
		revalidatePath('/director/finance')
		return { ok: true }
	} catch (error) {
		const message =
			error instanceof Error ? error.message : 'Не удалось зафиксировать затрату'
		return { ok: false, error: message }
	}
}

export async function deleteExpenseAction(
	id: string,
): Promise<ExpenseActionResult> {
	const reviewer = await getCurrentUser()
	if (!reviewer || reviewer.role !== 'director') {
		return { ok: false, error: 'Нет доступа' }
	}

	try {
		const deleted = await deleteExpense(id)
		if (!deleted) {
			return { ok: false, error: 'Запись не найдена' }
		}
		revalidatePath('/director/finance')
		return { ok: true }
	} catch (error) {
		const message =
			error instanceof Error ? error.message : 'Не удалось удалить затрату'
		return { ok: false, error: message }
	}
}
