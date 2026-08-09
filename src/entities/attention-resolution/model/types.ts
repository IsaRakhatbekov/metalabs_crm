/**
 * Типы сущности «Отметка о решении проблемы» — фиксирует, что сотрудник
 * созвонился со студентом по поводу пропусков подряд и разобрался.
 * consecutiveMissedLessonsAtResolution — снимок счётчика на момент отметки:
 * если студент потом пропустит больше уроков подряд, чем было отмечено,
 * это уже новый эпизод и он снова попадёт в списки риска.
 */

export type AttentionResolutionFull = {
	id: string
	studentId: string
	consecutiveMissedLessonsAtResolution: number
	/** id сотрудника, который зафиксировал решение проблемы */
	resolvedBy: string
	resolvedByName: string
	resolvedAt: string
	comment: string | null
}

export type CreateAttentionResolutionInput = Omit<
	AttentionResolutionFull,
	'id' | 'resolvedAt'
>
