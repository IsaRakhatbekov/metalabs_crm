/** Простая задача менеджера СММ-специалисту («обновить актуальное в Instagram» и т.п.). */

export type MarketingTaskStatus = 'todo' | 'done'

export type MarketingTaskFull = {
	id: string
	title: string
	description: string
	status: MarketingTaskStatus
	createdBy: string
	createdByName: string
	createdAt: string
	completedAt: string | null
}

export type CreateMarketingTaskInput = Omit<
	MarketingTaskFull,
	'id' | 'createdAt' | 'status' | 'completedAt'
>
