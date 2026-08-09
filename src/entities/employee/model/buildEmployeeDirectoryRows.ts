/** Строки общей таблицы всех сотрудников. */

import type { GroupFull } from '@/entities/group'
import type {
	EmployeeAccessLevel,
	EmployeeFilterSection,
	EmployeeFull,
	EmployeeRole,
	SalaryType,
} from './types'

export const EMPLOYEE_ROLE_LABEL: Record<EmployeeRole, string> = {
	mentor: 'Ментор',
	support: 'Саппорт',
	manager: 'Менеджер',
}

/** Порядок блоков в общей таблице: сначала менторы, потом саппорты, далее новые роли. */
const EMPLOYEE_ROLE_ORDER: EmployeeRole[] = ['mentor', 'support']

function roleSortIndex(role: string): number {
	const index = EMPLOYEE_ROLE_ORDER.indexOf(role as EmployeeRole)
	return index === -1 ? EMPLOYEE_ROLE_ORDER.length : index
}

export type EmployeeDirectoryRow = {
	id: string
	fullName: string
	phone: string
	login: string
	positionId: string
	role: string
	roleLabel: string
	groupNames: string[]
	/** Сумма уроков в неделю по всем факт. группам — для расчёта ставки за урок. */
	weeklyLessonsCount: number
	salaryType: SalaryType
	/** null — оклад ещё не задан, либо не нужен (salaryType === 'piece') */
	salary: number | null
	/** Норма рабочих дней в месяц — только для salaryType === 'workday' */
	workNormDays: number | null
	filterSection: EmployeeFilterSection
	accessLevel: EmployeeAccessLevel
}

export function buildEmployeeDirectoryRows(
	employees: EmployeeFull[],
	groups: GroupFull[],
	positionNameById: Map<string, string> = new Map(),
): EmployeeDirectoryRow[] {
	const groupsByEmployeeId = new Map<string, string[]>()
	const weeklyLessonsByEmployeeId = new Map<string, number>()

	for (const group of groups) {
		for (const member of [group.mentor, group.support]) {
			if (!member.id || member.id === 'unassigned') continue
			const list = groupsByEmployeeId.get(member.id) ?? []
			if (!list.includes(group.name)) list.push(group.name)
			groupsByEmployeeId.set(member.id, list)

			const weeklyLessons = weeklyLessonsByEmployeeId.get(member.id) ?? 0
			weeklyLessonsByEmployeeId.set(
				member.id,
				weeklyLessons + group.schedule.days.length,
			)
		}
	}

	return employees
		.map(employee => ({
			id: employee.id,
			fullName: employee.fullName,
			phone: employee.phone,
			login: employee.login,
			positionId: employee.positionId,
			role: employee.role,
			roleLabel:
				positionNameById.get(employee.positionId) ??
				EMPLOYEE_ROLE_LABEL[employee.role],
			groupNames: groupsByEmployeeId.get(employee.id) ?? [],
			weeklyLessonsCount: weeklyLessonsByEmployeeId.get(employee.id) ?? 0,
			salaryType: employee.salaryType,
			salary: employee.salary,
			workNormDays: employee.workNormDays,
			filterSection: employee.filterSection,
			accessLevel: employee.accessLevel,
		}))
		.sort((a, b) => {
			const byRole = roleSortIndex(a.role) - roleSortIndex(b.role)
			if (byRole !== 0) return byRole
			return a.fullName.localeCompare(b.fullName, 'ru')
		})
}

export function filterEmployeeDirectoryBySection(
	rows: EmployeeDirectoryRow[],
	section: string,
): EmployeeDirectoryRow[] {
	return rows.filter(row => row.filterSection === section)
}

export function filterEmployeeDirectoryRows(
	rows: EmployeeDirectoryRow[],
	query: string,
): EmployeeDirectoryRow[] {
	const normalized = query.trim().toLowerCase()
	if (!normalized) return rows

	return rows.filter(row => {
		const haystack = [
			row.fullName,
			row.phone,
			row.roleLabel,
			row.role,
			...row.groupNames,
		]
			.join(' ')
			.toLowerCase()

		return haystack.includes(normalized)
	})
}
