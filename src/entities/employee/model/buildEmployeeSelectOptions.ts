/** Опции Select для назначения ментора / саппорта в группу. */

import type { EmployeeFull, EmployeeRole } from './types'

export type EmployeeSelectOption = {
	value: string
	label: string
}

/**
 * Активные сотрудники выбранной роли → options для Select.
 * Архивных в список назначения не включаем.
 */
export function buildEmployeeSelectOptions(
	employees: EmployeeFull[],
	role: EmployeeRole,
): EmployeeSelectOption[] {
	return employees
		.filter(
			employee => employee.role === role && employee.status === 'active',
		)
		.slice()
		.sort((a, b) => a.fullName.localeCompare(b.fullName, 'ru'))
		.map(employee => ({
			value: employee.id,
			label: employee.fullName,
		}))
}

export function findEmployeeOptionLabel(
	options: EmployeeSelectOption[],
	id: string,
): string | null {
	return options.find(option => option.value === id)?.label ?? null
}
