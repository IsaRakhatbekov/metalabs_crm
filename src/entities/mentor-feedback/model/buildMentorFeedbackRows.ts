/** Отзывы + резолв группы/сотрудника по id в читаемое имя — для таблицы у менеджера/директора. */

import type { MentorFeedbackListItem } from './types'

export type MentorFeedbackRow = MentorFeedbackListItem & {
	groupName: string
	targetName: string
}

export function buildMentorFeedbackRows(
	items: MentorFeedbackListItem[],
	groups: { id: string; name: string }[],
	employees: { id: string; fullName: string }[],
): MentorFeedbackRow[] {
	const groupById = new Map(groups.map(group => [group.id, group.name]))
	const employeeById = new Map(employees.map(employee => [employee.id, employee.fullName]))

	return items.map(item => ({
		...item,
		groupName: groupById.get(item.groupId) ?? item.groupId,
		targetName: employeeById.get(item.targetId) ?? item.targetId,
	}))
}
