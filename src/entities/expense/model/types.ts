/** Затраты компании (коммуналка, канцелярия, интернет и т.п.) — фиксирует директор. */

export type ExpenseCategoryFull = {
	id: string
	name: string
}

export type CreateExpenseCategoryInput = {
	name: string
}

/**
 * Откуда пришла запись — вручную в кабинете или от Telegram-бота
 * (бот пока не подключён, но поле уже готово под интеграцию).
 */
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
	/** id директора, кто зафиксировал (или id бота — для будущей Telegram-интеграции) */
	recordedBy: string
	source: ExpenseSource
	createdAt: string
}

export type CreateExpenseRecordInput = {
	categoryId: string
	categoryLabel: string
	amount: number
	date: string
	note?: string | null
	recordedBy: string
	source?: ExpenseSource
}
