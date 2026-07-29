/** Пары ментор/саппорт по группам для таблицы сотрудников. */

import type { EmployeeFull } from './types'
import type { GroupFull } from '@/entities/group'

const DAY_LABEL: Record<string, string> = {
	mon: 'Пн',
	tue: 'Вт',
	wed: 'Ср',
	thu: 'Чт',
	fri: 'Пт',
	sat: 'Сб',
	sun: 'Вс',
}

export type EmployeePairRow = {
	role: 'mentor' | 'support'
	employeeId: string
	fullName: string
	phone?: string
	salary: number | null
	days: string
	time: string
	groupId: string
	groupName: string
}

export type EmployeePair = {
	groupId: string
	progress: number
	mentor: EmployeePairRow
	support: EmployeePairRow
}

function formatDays(days: string[]) {
	return days.map(day => DAY_LABEL[day] ?? day).join(' ')
}

export function buildEmployeePairs(
	groups: GroupFull[],
	employeesById: Map<string, EmployeeFull>,
	progressByGroupId: Map<string, number>,
): EmployeePair[] {
	return groups.map(group => {
		const days = formatDays(group.schedule.days)
		const time = group.schedule.time

		const toRow = (
			member: GroupFull['mentor'],
			role: 'mentor' | 'support',
		): EmployeePairRow => {
			const employee = employeesById.get(member.id)

			return {
				role,
				employeeId: member.id,
				fullName: employee?.fullName ?? member.name,
				phone: employee?.phone,
				salary: employee?.salary ?? null,
				days,
				time,
				groupId: group.id,
				groupName: group.name,
			}
		}

		return {
			groupId: group.id,
			progress: progressByGroupId.get(group.id) ?? 0,
			mentor: toRow(group.mentor, 'mentor'),
			support: toRow(group.support, 'support'),
		}
	})
}
