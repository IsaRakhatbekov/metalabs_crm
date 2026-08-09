/** Разобранное ботом действие, которое ждёт подтверждения от директора. In-memory: бот однопользовательский. */

export type PendingExpense = {
	kind: 'expense'
	amount: number
	/** YYYY-MM-DD */
	date: string
	note: string
	/** null — категория ещё не существует, categoryLabel тогда содержит предложенное имя. */
	categoryId: string | null
	categoryLabel: string
	employeeId: string | null
	employeeName: string | null
}

export type PendingAdvance = {
	kind: 'advance'
	amount: number
	/** YYYY-MM-DD */
	date: string
	note: string
	employeeId: string
	employeeName: string
}

export type PendingPiecePayment = {
	kind: 'piece-payment'
	amount: number
	/** YYYY-MM-DD */
	date: string
	note: string
	employeeId: string
	employeeName: string
}

export type PendingAction = PendingExpense | PendingAdvance | PendingPiecePayment

const pendingByChat = new Map<number, PendingAction>()

export function setPending(chatId: number, action: PendingAction): void {
	pendingByChat.set(chatId, action)
}

export function getPending(chatId: number): PendingAction | undefined {
	return pendingByChat.get(chatId)
}

export function clearPending(chatId: number): void {
	pendingByChat.delete(chatId)
}
