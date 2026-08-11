/**
 * Типы сущности «Чек-ин сотрудника» — ментор/саппорт сам отмечает, что пришёл
 * на конкретный урок (фото + реальное время), в отличие от entities/employee-attendance
 * (журнал отсутствий, который заполняет вручную директор/менеджер задним числом).
 * Опоздание (minutesLate > LATE_THRESHOLD_MINUTES) автоматически создаёт запись
 * в том же журнале отсутствий (тип 'late') — см. api/createCheckInAction.ts.
 */

export const LATE_THRESHOLD_MINUTES = 15
export const MISSING_THRESHOLD_MINUTES = 40

export type EmployeeCheckInStatus = 'on-time' | 'late'

export type EmployeeCheckInFull = {
	id: string
	employeeId: string
	/** ФИО на момент отметки — снимок, не зависит от переименования сотрудника */
	employeeName: string
	groupId: string
	groupName: string
	lessonId: string
	/** YYYY-MM-DD */
	date: string
	/** HH:mm — время начала урока по расписанию группы, на момент отметки */
	scheduledTime: string
	/** ISO-таймстамп реального момента отметки */
	checkedInAt: string
	photoDataUrl: string
	minutesLate: number
	status: EmployeeCheckInStatus
}

export type CreateEmployeeCheckInInput = Omit<EmployeeCheckInFull, 'id'>
