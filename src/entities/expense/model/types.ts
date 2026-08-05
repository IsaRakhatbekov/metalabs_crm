/** Затраты компании (коммуналка, канцелярия, интернет и т.п.) — фиксирует директор. */

export type ExpenseCategoryFull = {
	id: string
	name: string
}

export type CreateExpenseCategoryInput = {
	name: string
}

/** Откуда пришла запись — вручную в кабинете или от Telegram-бота. */
export type ExpenseSource = 'manual' | 'telegram'

export type ExpenseRecordFull = {
	id: string
	categoryId: string
	/** Денормализованное название категории — не теряется, если категорию переименуют/удалят. */
	categoryLabel: string
	amount: number
	/** YYYY-MM-DD */
	date: string
	note: string | null
	/** id директора, кто зафиксировал (или id бота) */
	recordedBy: string
	source: ExpenseSource
	createdAt: string
	/**
	 * Кому из сотрудников относится затрата (обычно категория «Зарплаты») —
	 * необязательно, ставится вручную в форме или ботом по распознанному имени.
	 * employeeName денормализован по тому же принципу, что и categoryLabel.
	 */
	employeeId: string | null
	employeeName: string | null
}

export type CreateExpenseRecordInput = {
	categoryId: string
	categoryLabel: string
	amount: number
	date: string
	note?: string | null
	recordedBy: string
	source?: ExpenseSource
	employeeId?: string | null
	employeeName?: string | null
}
