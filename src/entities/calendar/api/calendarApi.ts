/**
 * Календарь не ходит в свой эндпоинт: собирается из getLessons + getGroups + getClassrooms.
 * Оплаты передаются снаружи через params.payments (из entities/payment).
 */

import { getClassrooms } from '@/entities/classroom'
import { getGroups } from '@/entities/group'
import { getLessons } from '@/entities/lesson'
import { buildCalendar } from '../model/buildCalendar'
import type { CalendarModel, CalendarPaymentItem, CalendarViewMode } from '../model/types'

export type GetCalendarParams = {
	mode: CalendarViewMode
	range: {
		from: string
		to: string
	}
	/** Срез роли: только эти группы. Без параметра — все группы. */
	groupIds?: string[]
	/** Срез оплат роли (директор/менеджер — все; студент на /payment — свои). */
	payments?: CalendarPaymentItem[]
}

export async function getCalendar(
	params: GetCalendarParams,
): Promise<CalendarModel> {
	const [lessons, groups, classrooms] = await Promise.all([
		getLessons(),
		getGroups(),
		getClassrooms(),
	])

	const filteredGroups = params.groupIds
		? groups.filter(group => params.groupIds!.includes(group.id))
		: groups

	const allowedGroupIds = new Set(filteredGroups.map(group => group.id))
	const filteredLessons = lessons.filter(lesson =>
		allowedGroupIds.has(lesson.groupId),
	)

	return buildCalendar({
		mode: params.mode,
		range: params.range,
		lessons: filteredLessons,
		groups: filteredGroups,
		classrooms,
		payments: params.payments ?? [],
	})
}
