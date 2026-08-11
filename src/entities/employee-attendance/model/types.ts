/**
 * Типы сущности «Отсутствие/замена сотрудника» — журнал фактов, которые влияют
 * на зарплату (прогул, отпуск, отгул) или требуют учёта (замена коллеги).
 * Актуально только для salaryType 'lesson'/'workday' — у сдельных нет графика,
 * который можно пропустить.
 */

/**
 * 'extra-lesson' — обратный случай: не отсутствие, а доп. занятие сверх расписания
 * группы (ментор/саппорт позанимался с студентом дополнительно) — прибавляет к
 * зарплате, а не вычитает. Живёт в том же журнале, что и отсутствия, по решению
 * пользователя (один раздел учёта корректировок зарплаты, а не два похожих).
 *
 * 'late' — опоздание, создаётся автоматически системой по фото-отметке прихода
 * (entities/employee-checkin), НЕ вручную директором/менеджером — см.
 * EmployeeAbsenceBlock.tsx, там этот тип сознательно не выбираем руками.
 * deductionAmount по умолчанию 0 — директор сам решает, когда (например с
 * 3-го раза) вписать штраф вручную, автоматика суммы не считает.
 */
export type AbsenceType =
	| 'no-show'
	| 'vacation'
	| 'day-off'
	| 'substitution'
	| 'extra-lesson'
	| 'late'

export type AbsenceRecordFull = {
	id: string
	employeeId: string
	/** ФИО на момент фиксации — снимок, не зависит от переименования сотрудника */
	employeeName: string
	type: AbsenceType
	/** YYYY-MM-DD */
	dateFrom: string
	/** YYYY-MM-DD */
	dateTo: string
	/** Только для type === 'substitution' — кто заменял */
	substituteEmployeeId: string | null
	substituteEmployeeName: string | null
	/**
	 * Оплачивается ли этот период (актуально для отпуска/отгула — директор решает
	 * на конкретном случае). true — вычета нет, deductionAmount игнорируется.
	 */
	paid: boolean
	/** Сумма вычета из зарплаты, сом. 0 если paid === true. */
	deductionAmount: number
	/** Доплата замещающему (substituteEmployeeId), сом. Только для type === 'substitution'. */
	substituteBonusAmount: number
	/** Только для type === 'extra-lesson' — с кем занимались, снимок ФИО. */
	studentId: string | null
	studentName: string | null
	/** Сумма надбавки за доп. занятие, сом. Только для type === 'extra-lesson'. */
	extraLessonAmount: number
	comment: string | null
	/** id директора/менеджера, кто зафиксировал */
	recordedBy: string
	recordedAt: string
}

export type CreateAbsenceRecordInput = Omit<AbsenceRecordFull, 'id' | 'recordedAt'>
