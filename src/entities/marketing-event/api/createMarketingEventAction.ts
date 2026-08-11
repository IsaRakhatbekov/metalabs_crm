'use server'

/** Менеджер (или директор) создаёт событие компании — выезд, презентация, спикер на уроке и т.п. */

import { revalidatePath } from 'next/cache'
import { getCurrentUser } from '@/entities/user/api/getCurrentUser'
import { createMarketingEvent } from './marketingEventApi'
import type { MarketingEventType } from '../model/types'

export type CreateMarketingEventFormInput = {
	title: string
	type: MarketingEventType
	date: string
	time: string | null
	location: string
	speakerId: string | null
	speakerExtraPay: number | null
	groupId: string | null
	description: string
}

export type CreateMarketingEventResult = { ok: true } | { ok: false; error: string }

export async function createMarketingEventAction(
	input: CreateMarketingEventFormInput,
): Promise<CreateMarketingEventResult> {
	const reviewer = await getCurrentUser()
	if (!reviewer || (reviewer.role !== 'director' && reviewer.role !== 'manager')) {
		return { ok: false, error: 'Нет доступа' }
	}

	if (!input.title.trim() || !input.date) {
		return { ok: false, error: 'Укажите название и дату' }
	}

	await createMarketingEvent({
		...input,
		title: input.title.trim(),
		description: input.description.trim(),
		createdBy: reviewer.id,
	})

	revalidatePath('/manager/events')
	revalidatePath('/director/events')
	revalidatePath('/marketing')

	return { ok: true }
}
