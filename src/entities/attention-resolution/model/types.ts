/**
 * Типы сущности «Отметка о решении проблемы» — фиксирует, что сотрудник
 * созвонился со студентом (по поводу пропусков подряд, общей посещаемости или
 * несданных ДЗ — любой причины, из-за которой студент попал в «Критично»/«Внимание»)
 * и разобрался. Все три *AtResolution — снимок показателей на момент отметки: если
 * любой из них потом станет хуже, чем был на момент отметки, это уже новый эпизод
 * риска, и студент снова попадёт в списки.
 */

export type AttentionResolutionFull = {
	id: string
	studentId: string
	consecutiveMissedLessonsAtResolution: number
	missedLessonsAtResolution: number
	missedHomeworkAtResolution: number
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
