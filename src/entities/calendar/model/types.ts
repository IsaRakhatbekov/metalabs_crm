/**
 * Календарь (§3.6) — не хранимая сущность, а view-модель поверх Урока,
 * старта Группы и (для директора/менеджера) Оплаты.
 * Праздники — отдельный справочник, пока не входят в модель.
 */

export type CalendarViewMode = 'year' | 'month' | 'week'

/** Срез урока для ячейки календаря */
export type CalendarLessonItem = {
	id: string
	date: string
	timeStart: string
	timeEnd: string
	topic: string
	groupId: string
	groupName: string
	mentorName: string
	supportName: string
	/** id аудитории группы; null если не назначена */
	classroomId: string | null
	/** Название аудитории группы; null если не назначена */
	classroomName: string | null
}

/** Отметка старта новой группы на календаре */
export type CalendarGroupStart = {
	groupId: string
	groupName: string
	date: string
}

/**
 * Плановая оплата на календаре.
 * Передаётся только в срезах директора и менеджера; у остальных ролей — пустой массив.
 */
export type CalendarPaymentItem = {
	studentId: string
	studentName: string
	plannedDate: string
	status: 'paid' | 'due' | 'overdue'
	/** Плановая сумма за месяц (KGS) */
	amount: number
	/** Группа студента */
	groupId: string
	/** Название группы студента */
	groupName: string
}

/**
 * Аванс сотрудника на календаре.
 * Передаётся только в срезе директора; у остальных ролей — пустой массив.
 */
export type CalendarAdvanceItem = {
	employeeId: string
	employeeName: string
	issuedAt: string
	amount: number
	note?: string
}

export type CalendarDay = {
	date: string
	lessons: CalendarLessonItem[]
	groupStarts: CalendarGroupStart[]
	payments: CalendarPaymentItem[]
	advances: CalendarAdvanceItem[]
}

/** Базовая модель календаря — один контракт на все роли */
export type CalendarModel = {
	mode: CalendarViewMode
	range: {
		from: string
		to: string
	}
	days: CalendarDay[]
}
