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
	/**
	 * Чек оплаты — пока нет S3, храним локальный object URL с превью (см. CreateLessonForm
	 * для того же паттерна с фото материалов урока). null — чек не прикрепляли.
	 */
	receiptUrl: string | null
}

/**
 * Платёжный профиль одного студента.
 * amount — постоянная база (план группы или индивидуальная на всё обучение).
 * followsGroupPrice — при смене group.price обновлять amount (если нет другой логики).
 * tempAmount + tempUntilMonth — скидка на несколько месяцев; потом снова база.
 * nextPlannedDate — ближайшая дата (разовый перенос или пересчёт при смене paymentDay).
 * status пересчитывается при отметке оплаты / смене даты.
 * history — прошлые факты, при смене amount/paymentDay не меняется.
 */
export type PaymentFull = {
	id: string
	studentId: string
	/** Постоянная плановая сумма за месяц (KGS) */
	amount: number
	/**
	 * true — база с плана группы (обновляется при смене group.price).
	 * false — постоянная индивидуальная до конца обучения.
	 */
	followsGroupPrice: boolean
	/**
	 * Временная сумма (скидка). null — нет временной скидки.
	 * Действует в месяцах asOfMonth ≤ tempUntilMonth.
	 */
	tempAmount: number | null
	/** Последний месяц скидки YYYY-MM включительно; null — нет скидки */
	tempUntilMonth: string | null
	/** День месяца 1–28 (безопасно для февраля) */
	paymentDay: number
	/** Ближайшая плановая дата YYYY-MM-DD */
	nextPlannedDate: string
	status: PaymentStatus
	history: PaymentRecord[]
}

/** Создание: id, status и history выдаёт API/мок. */
export type CreatePaymentInput = Omit<
	PaymentFull,
	| 'id'
	| 'status'
	| 'history'
	| 'followsGroupPrice'
	| 'tempAmount'
	| 'tempUntilMonth'
> & {
	/** По умолчанию true — план группы */
	followsGroupPrice?: boolean
	tempAmount?: number | null
	tempUntilMonth?: string | null
}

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
	receiptUrl?: string | null
}
