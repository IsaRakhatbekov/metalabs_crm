/** Типы сущности «Причина ухода» — раздельные справочники для студентов и сотрудников. */

export type LeaveReasonTargetType = 'student' | 'employee'

export type LeaveReasonFull = {
	id: string
	label: string
	targetType: LeaveReasonTargetType
}

export type CreateLeaveReasonInput = {
	label: string
	targetType: LeaveReasonTargetType
}

/** targetType при редактировании не меняем — переименование, не перекатегоризация. */
export type UpdateLeaveReasonInput = {
	label: string
}
