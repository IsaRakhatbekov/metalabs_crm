/**
 * Событие компании (выезд, презентация проектов, урок со спикером и т.п.) —
 * создаёт менеджер, СММ и остальные роли видят только на чтение, чтобы не
 * дёргать менеджеров лишний раз с вопросом «что и когда у нас происходит».
 */

export type MarketingEventType = 'trip' | 'presentation' | 'lesson_speaker' | 'other'

export const MARKETING_EVENT_TYPE_LABEL: Record<MarketingEventType, string> = {
	trip: 'Выезд',
	presentation: 'Презентация проектов',
	lesson_speaker: 'Урок со спикером',
	other: 'Другое',
}

export type MarketingEventFull = {
	id: string
	title: string
	type: MarketingEventType
	/** YYYY-MM-DD */
	date: string
	/** HH:MM, необязательно */
	time: string | null
	location: string
	/** Ментор/сотрудник-спикер — необязательно, не у каждого события есть спикер. */
	speakerId: string | null
	/** Доп. оплата спикеру за это событие, если есть. */
	speakerExtraPay: number | null
	/** Группа, к которой относится событие (напр. чья презентация проектов) — необязательно. */
	groupId: string | null
	description: string
	createdBy: string
	createdAt: string
}

export type CreateMarketingEventInput = Omit<MarketingEventFull, 'id' | 'createdAt'>
