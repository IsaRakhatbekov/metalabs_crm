/** Типы сущности Домашнее задание: полная модель (§3.3, §3.4). */

export type HomeworkType = 'regular' | 'exam'

/** Статус сдачи студента по ДЗ. */
export type HomeworkSubmissionStatus =
	| 'not_submitted'
	| 'on_review'
	| 'returned'
	| 'accepted'

/** Статус одной попытки (после того как студент уже что-то отправил). */
export type HomeworkAttemptStatus = 'on_review' | 'returned' | 'accepted'

/** Код решения ДЗ: отдельные поля HTML/CSS/JS (редактор в стиле CodePen). */
export type HomeworkCode = {
	html: string
	css: string
	js: string
}

/**
 * Одна попытка сдачи.
 * При возврате студент сдаёт снова — появляется новая попытка с version + 1.
 */
export type HomeworkAttempt = {
	version: number
	code: HomeworkCode
	submittedAt: string
	status: HomeworkAttemptStatus
	/** Текст проверки от ментора/саппорта; null — ещё не проверено */
	feedback: string | null
	/** Балл за эту попытку; null — ещё не выставлен или работа возвращена */
	score: number | null
	reviewedAt: string | null
	/** id ментора/саппорта; null — ещё не проверено */
	reviewedBy: string | null
}

/**
 * Сдача конкретного студента.
 * Поля code / feedback / score / … — актуальное состояние (последняя попытка).
 * attempts — вся история (чтобы после возврата ничего не терялось).
 */
export type HomeworkSubmission = {
	studentId: string
	status: HomeworkSubmissionStatus
	/** Актуальный код; null — ещё не сдавал */
	code: HomeworkCode | null
	submittedAt: string | null
	/** Итоговый балл за ДЗ; null — ещё не выставлен */
	score: number | null
	feedback: string | null
	reviewedAt: string | null
	reviewedBy: string | null
	attempts: HomeworkAttempt[]
}

/** Черновик проверки от ИИ — поле под будущее, пока всегда null. */
export type HomeworkAiDraft = {
	feedback: string
	score: number
}

/** Картинка к описанию ДЗ (ТЗ §3.3) — URL, без загрузки файла. */
export type HomeworkImage = {
	id: string
	name: string
	url: string
}

export type HomeworkFull = {
	id: string
	groupId: string
	/**
	 * Урок, к которому привязано ДЗ.
	 * null — ДЗ без привязки к конкретному занятию.
	 */
	lessonId: string | null
	title: string
	description: string
	/** Картинки к описанию — отдельно от текста. */
	images: HomeworkImage[]
	/** null = вся группа */
	assignedStudentIds: string[] | null
	/** Дедлайн сдачи — только здесь, не у урока */
	dueAt: string
	type: HomeworkType
	maxScore: number
	createdAt: string
	updatedAt: string
	aiDraft: HomeworkAiDraft | null
	submissions: HomeworkSubmission[]
}

/** Создание: id, даты, submissions и aiDraft выдаёт API/мок. */
export type CreateHomeworkInput = Omit<
	HomeworkFull,
	'id' | 'createdAt' | 'updatedAt' | 'submissions' | 'aiDraft'
>

export type UpdateHomeworkInput = Partial<
	Omit<HomeworkFull, 'id' | 'createdAt'>
>

/** Студент отправляет код на проверку. */
export type SubmitHomeworkInput = {
	studentId: string
	code: HomeworkCode
}

/** Ментор/саппорт принимает работу и ставит балл. */
export type ReviewHomeworkInput = {
	studentId: string
	score: number
	feedback: string
	reviewedBy: string
}

/** Ментор/саппорт возвращает работу на доработку. */
export type ReturnHomeworkInput = {
	studentId: string
	feedback: string
	reviewedBy: string
}
