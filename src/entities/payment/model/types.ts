/** Типы сущности Оплата: полная модель (§3.9). Ежемесячно, день и сумма — кастом на студента. */

/** Текущий статус периода: paid / due / overdue. Меняет менеджер при фиксации оплаты. */
export type PaymentStatus = 'paid' | 'due' | 'overdue'

/** Способ фактического платежа. */
export type PaymentMethod = 'cash' | 'online'

/**
 * Одна запись в истории — факт оплаты.
 * amount может отличаться от плановой суммы (частичная / другая сумма).
 */
export type PaymentRecord = {
	id: string
	amount: number
	paidAt: string
	method: PaymentMethod
	/** id директора/менеджера, кто зафиксировал */
	recordedBy: string
	note: string | null
}

/**
 * Платёжный профиль одного студента.
 * amount и paymentDay — правило на все следующие месяцы (правит директор/менеджер).
 * nextPlannedDate — ближайшая дата (разовый перенос или пересчёт при смене paymentDay).
 * status пересчитывается при отметке оплаты / смене даты.
 * history — прошлые факты, при смене amount/paymentDay не меняется.
 */
export type PaymentFull = {
	id: string
	studentId: string
	/** Плановая сумма за месяц (KGS) */
	amount: number
	/** День месяца 1–28 (безопасно для февраля) */
	paymentDay: number
	/** Ближайшая плановая дата YYYY-MM-DD */
	nextPlannedDate: string
	status: PaymentStatus
	history: PaymentRecord[]
}

/** Создание: id, status и history выдаёт API/мок. */
export type CreatePaymentInput = Omit<PaymentFull, 'id' | 'status' | 'history'>

/**
 * Правка кастома директора/менеджера.
 * studentId и history через update не трогаем — история только через запись платежа.
 */
export type UpdatePaymentInput = Partial<
	Omit<PaymentFull, 'id' | 'studentId' | 'history'>
>

/** Зафиксировать факт оплаты (директор/менеджер). */
export type AddPaymentRecordInput = {
	amount: number
	paidAt: string
	method: PaymentMethod
	recordedBy: string
	note?: string | null
}
