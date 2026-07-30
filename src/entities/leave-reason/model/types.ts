/** Типы сущности «Причина ухода» — общий справочник для студентов и сотрудников. */

export type LeaveReasonFull = {
	id: string
	label: string
}

export type CreateLeaveReasonInput = {
	label: string
}

export type UpdateLeaveReasonInput = Partial<CreateLeaveReasonInput>
