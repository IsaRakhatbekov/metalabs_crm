/**
 * Отчёт СММ-специалиста — поля взяты дословно из присланного шаблона
 * (Отчёт SMM-специалиста.pdf, разделы 1-13). Раздел 14 «Доп. материалы»
 * сознательно не реализован (по решению пользователя — файлового хранилища
 * для видео нет). Раздел 15 (5-стадийный статус) упрощён: СММ заполняет и
 * сразу отправляет директору, без цикла «на доработку» — просто фиксируем,
 * когда создан и когда отправлен. Раздел 16 — необязательный комментарий
 * директора, без формального статуса.
 */

export type MarketingReportSocialNetwork =
	| 'instagram'
	| 'tiktok'
	| 'youtube'
	| 'telegram'
	| 'facebook'
	| 'other'

export const SOCIAL_NETWORK_LABEL: Record<MarketingReportSocialNetwork, string> = {
	instagram: 'Instagram',
	tiktok: 'TikTok',
	youtube: 'YouTube',
	telegram: 'Telegram',
	facebook: 'Facebook',
	other: 'Другое',
}

/** П.5/6 — карточка публикации (лучший/неэффективный контент). */
export type ReportContentItem = {
	id: string
	title: string
	link: string
	contentType: string
	reach: number
	views: number
	likes: number
	comments: number
	shares: number
	saves: number
	/** «Почему сработало» для лучшего контента, «Почему не сработало» для неэффективного. */
	note: string
}

/** П.7 — рекламная кампания. */
export type ReportAdCampaign = {
	id: string
	name: string
	platform: string
	period: string
	budget: number
	impressions: number
	reach: number
	clicks: number
	ctr: number
	cpc: number
	leadsCount: number
	cpl: number
	salesCount: number
	cac: number
	roas: number
	resultComment: string
}

/** П.10 — выполненная задача за период. */
export type ReportTaskStatus = 'done' | 'partial' | 'not_done'

export const REPORT_TASK_STATUS_LABEL: Record<ReportTaskStatus, string> = {
	done: 'Выполнено',
	partial: 'Частично выполнено',
	not_done: 'Не выполнено',
}

export type ReportCompletedTask = {
	id: string
	title: string
	description: string
	status: ReportTaskStatus
}

/** П.11 — проблема за период. */
export type ReportProblemStatus = 'resolved' | 'in_progress' | 'not_resolved'

export const REPORT_PROBLEM_STATUS_LABEL: Record<ReportProblemStatus, string> = {
	resolved: 'Решено',
	in_progress: 'В процессе',
	not_resolved: 'Не решено',
}

export type ReportProblem = {
	id: string
	title: string
	description: string
	reason: string
	whatWasDone: string
	status: ReportProblemStatus
}

/** П.13 — задача на следующий период. */
export type NextPeriodTaskPriority = 'low' | 'medium' | 'high'

export const NEXT_PERIOD_TASK_PRIORITY_LABEL: Record<NextPeriodTaskPriority, string> = {
	low: 'Низкий',
	medium: 'Средний',
	high: 'Высокий',
}

export type NextPeriodTask = {
	id: string
	title: string
	description: string
	priority: NextPeriodTaskPriority
}

export type MarketingReportFull = {
	id: string
	submittedBy: string
	submittedByName: string
	/** Когда СММ начала заполнять — на практике совпадает с моментом отправки (заполняет и сразу шлёт). */
	createdAt: string
	submittedAt: string

	// 1. Основная информация
	periodStart: string
	periodEnd: string
	socialNetworks: MarketingReportSocialNetwork[]

	// 2. Контент за период
	plannedPublications: number
	publishedPosts: number
	publishedReels: number
	publishedStories: number
	otherContent: string
	planCompletionPercent: number

	// 3. Статистика — подписчики
	followersStart: number
	followersEnd: number
	newFollowers: number
	unfollowed: number

	// 3. Статистика — охват и просмотры
	totalReach: number
	impressions: number
	videoViews: number
	reelsViews: number
	storiesViews: number

	// 3. Статистика — вовлечённость
	likes: number
	comments: number
	shares: number
	saves: number
	engagementRatePercent: number

	// 4. Лиды и заявки
	incomingMessages: number
	newLeads: number
	applications: number
	trialSignups: number
	paidCount: number
	newStudentsFromSocial: number
	mainLeadSource: string
	resultsComment: string

	// 5/6. Лучший / неэффективный контент
	bestContent: ReportContentItem[]
	worstContent: ReportContentItem[]
	/** Только для раздела 6 — «Что можно улучшить». */
	whatToImprove: string

	// 7. Рекламные кампании
	adCampaigns: ReportAdCampaign[]

	// 8. Работа с аудиторией
	mainAudience: string
	audienceChanges: string
	mainInterests: string
	bestTopics: string
	mostInterestingTopics: string
	additionalNotes: string

	// 9. Работа с сообщениями и комментариями
	totalMessages: number
	processedMessages: number
	unprocessedMessages: number
	totalComments: number
	processedComments: number
	negativeCount: number
	positiveCount: number

	// 10. Выполненные задачи
	completedTasks: ReportCompletedTask[]

	// 11. Проблемы за период
	problems: ReportProblem[]

	// 12. Итоги периода
	whatWentWell: string
	whatDidntWork: string
	mainConclusions: string
	recommendations: string

	// 13. Цели на следующий период
	plannedPosts: number
	plannedReels: number
	plannedStories: number
	plannedFollowerGrowth: number
	plannedReach: number
	plannedLeads: number
	plannedApplications: number
	plannedSales: number
	nextPeriodTasks: NextPeriodTask[]

	// 16. Комментарий директора — необязательно, без формального статуса
	directorComment: string | null
}

export type CreateMarketingReportInput = Omit<
	MarketingReportFull,
	'id' | 'createdAt' | 'submittedAt' | 'submittedByName' | 'directorComment'
>
