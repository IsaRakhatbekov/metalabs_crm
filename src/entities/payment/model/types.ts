/** Типы сущности Оплата: полная модель (§3.9). Ежемесячно, день и сумма — кастом на студента. */

/** Текущий статус периода: paid / due / overdue. Меняет менеджер при фиксации оплаты. */
export type PaymentStatus = 'paid' | 'due' | 'overdue'

/** Способ фактического платежа. */
export type PaymentMethod = 'cash' | 'online'

/**
 * Отсрочка платежа: студент попросил перенести срок оплаты этого месяца.
 * Применяется сразу к nextPlannedDate (перенос реальной даты — учитывается везде:
 * должники, календарь, ближайшие платежи), это поле — только память о самом факте
 * отсрочки (откуда/куда/кто/когда) для бейджа "была отсрочка" и вкладки "Отсрочка".
 * Пока toDate >= сегодня — считается ещё актуальной (виден бейдж с новой датой).
 */
export type PaymentDeferral = {
	/** Дата, которая была до отсрочки (YYYY-MM-DD) */
	fromDate: string
	/** Новая согласованная дата платежа YYYY-MM-DD (= nextPlannedDate на момент отсрочки) */
	toDate: string
	note: string | null
	/** id менеджера/директора, кто зафиксировал отсрочку */
	recordedBy: string
	/** Дата фиксации YYYY-MM-DD */
	requestedAt: string
}

/**
 * Одна строка индивидуального графика оплаты: конкретная сумма на конкретный месяц.
 * Для случаев вроде "50% при записи, остаток неравными частями по месяцам" —
 * обычная модель (amount/tempAmount) умеет только одну повторяющуюся сумму,
 * график — произвольные суммы на выбранные месяцы. Приоритет выше temp-скидки
 * и плана группы (см. resolveEffectivePaymentAmount): раз менеджер явно задал
 * сумму на месяц, она и действует.
 */
export type PaymentScheduleItem = {
	id: string
	/** YYYY-MM */
	month: string
	amount: number
}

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
	/** Активная отсрочка текущего платежа; null — отсрочки нет. */
	activeDeferral: PaymentDeferral | null
	/** Индивидуальный график оплаты по месяцам; null — обычный режим. */
	schedule: PaymentScheduleItem[] | null
}

/** Создание: id, status, history и activeDeferral выдаёт API/мок. */
export type CreatePaymentInput = Omit<
	PaymentFull,
	| 'id'
	| 'status'
	| 'history'
	| 'activeDeferral'
	| 'followsGroupPrice'
	| 'tempAmount'
	| 'tempUntilMonth'
	| 'schedule'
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
	/**
	 * Полная плановая сумма месяца на момент фиксации (resolveEffectivePaymentAmount) —
	 * нужна, чтобы понять, закрывает ли эта запись месяц полностью или это частичная
	 * оплата (сумма всех записей месяца всё ещё меньше долга). Без неё запись считается
	 * закрывающей месяц целиком (обратная совместимость).
	 */
	dueAmountHint?: number
}
