/**
 * Анонимный отзыв студента про ментора/саппорта — внутренний инструмент для
 * менеджера/директора, не публичная витрина (не путать с entities/review).
 * studentId хранится только для защиты от повторной отправки — наружу (даже
 * в ответ менеджеру/директору) никогда не отдаётся, см. MentorFeedbackListItem.
 */

export type MentorFeedbackTargetRole = 'mentor' | 'support'

export type MentorFeedbackCategory =
	| 'late'
	| 'too_fast'
	| 'too_slow'
	| 'unclear'
	| 'no_answers'
	| 'cancels'
	| 'rude'
	| 'other'

export const MENTOR_FEEDBACK_CATEGORY_LABEL: Record<MentorFeedbackCategory, string> = {
	late: 'Опаздывает на занятия',
	too_fast: 'Слишком быстрый темп объяснения',
	too_slow: 'Слишком медленный темп объяснения',
	unclear: 'Плохо объясняет материал / непонятно',
	no_answers: 'Не отвечает на вопросы',
	cancels: 'Часто отменяет/переносит занятия',
	rude: 'Грубое или неуважительное отношение',
	other: 'Другое',
}

/** Полная запись — существует только на сервере/в моке, наружу целиком не отдаётся. */
export type MentorFeedbackFull = {
	id: string
	studentId: string
	groupId: string
	targetRole: MentorFeedbackTargetRole
	targetId: string
	category: MentorFeedbackCategory
	comment: string
	createdAt: string
}

/** То, что реально уходит менеджеру/директору — без studentId. */
export type MentorFeedbackListItem = Omit<MentorFeedbackFull, 'studentId'>

export type CreateMentorFeedbackInput = Omit<MentorFeedbackFull, 'id' | 'createdAt'>
