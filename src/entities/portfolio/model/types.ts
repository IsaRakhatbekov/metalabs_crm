/** Типы сущности Портфолио: полная модель (§3.8). */

/** Черновик → на модерации → опубликовано / отклонено. */
export type PortfolioStatus = 'draft' | 'pending' | 'published' | 'rejected'

export type PortfolioLinks = {
	/** Ссылка на живой проект (сайт, демо) */
	project: string | null
	github: string | null
	linkedin: string | null
}

/**
 * Полная модель карточки проекта.
 * Имя студента и название курса на витрине подмешиваются сверху из student/group —
 * здесь только ссылки studentId / groupId.
 */
export type PortfolioFull = {
	id: string
	studentId: string
	groupId: string
	title: string
	description: string
	/**
	 * Скриншоты проекта (1+ URL).
	 * Пока строки; загрузка файлов — когда будет хранилище (S3).
	 */
	screenshots: string[]
	links: PortfolioLinks
	status: PortfolioStatus
	/** Заполняется при reject; иначе null */
	rejectReason: string | null
	createdAt: string
	updatedAt: string
	/** Когда статус стал published; иначе null */
	publishedAt: string | null
}

/** Создание: id, status, даты и rejectReason выдаёт API/мок. */
export type CreatePortfolioInput = Omit<
	PortfolioFull,
	| 'id'
	| 'status'
	| 'rejectReason'
	| 'createdAt'
	| 'updatedAt'
	| 'publishedAt'
>

/** studentId и groupId после создания не меняем. */
export type UpdatePortfolioInput = Partial<
	Omit<PortfolioFull, 'id' | 'studentId' | 'groupId' | 'createdAt'>
>
