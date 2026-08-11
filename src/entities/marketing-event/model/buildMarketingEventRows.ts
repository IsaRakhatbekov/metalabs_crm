/** События + резолв спикера/группы по id в читаемое имя. */

import type { MarketingEventFull } from './types'

export type MarketingEventRow = MarketingEventFull & {
	speakerName: string | null
	groupName: string | null
}

export function buildMarketingEventRows(
	events: MarketingEventFull[],
	employees: { id: string; fullName: string }[],
	groups: { id: string; name: string }[],
): MarketingEventRow[] {
	const employeeById = new Map(employees.map(employee => [employee.id, employee.fullName]))
	const groupById = new Map(groups.map(group => [group.id, group.name]))

	return events.map(event => ({
		...event,
		speakerName: event.speakerId ? (employeeById.get(event.speakerId) ?? event.speakerId) : null,
		groupName: event.groupId ? (groupById.get(event.groupId) ?? event.groupId) : null,
	}))
}
