/**
 * Типы сущности «Запись ухода» — лог фактов удаления студента / увольнения сотрудника
 * с причиной, для аналитики директора. reasonLabel — снимок текста причины на момент
 * записи, не зависит от последующего переименования/удаления причины в справочнике.
 */

export type LeaveTargetType = 'student' | 'employee'

export type LeaveRecordFull = {
	id: string
	targetType: LeaveTargetType
	/** id удалённого студента / уволенного сотрудника */
	targetId: string
	/** ФИО на момент записи */
	targetName: string
	/** Название группы (студент) или должности (сотрудник) на момент записи */
	contextLabel: string
	reasonId: string
	reasonLabel: string
	comment: string | null
	/** id директора/менеджера, кто зафиксировал */
	recordedBy: string
	recordedAt: string
}

export type CreateLeaveRecordInput = Omit<LeaveRecordFull, 'id' | 'recordedAt'>
