/**
 * Полная финансовая сводка по сотрудникам за месяц: оклад, авансы, премии
 * за выполненные планы, итог к выплате (переиспользует calcEmployeeFinanceSummary).
 * В отличие от оплат студентов, у оклада нет статуса "оплачено/ожидает" —
 * это просто факты за месяц.
 */

import { calcEmployeeFinanceSummary } from './calcEmployeeFinance'
import { EMPLOYEE_ROLE_LABEL } from './buildEmployeeDirectoryRows'
import type { EmployeeFull } from './types'

export type MonthEmployeeFinanceRow = {
	employeeId: string
	fullName: string
	roleLabel: string
	salary: number
	advancesThisMonth: number
	bonusesThisMonth: number
	amountToPay: number
}

export function buildMonthEmployeeFinanceReport(
	employees: EmployeeFull[],
	month: string,
	positionNameById: Map<string, string> = new Map(),
): MonthEmployeeFinanceRow[] {
	return employees
		.map(employee => {
			const summary = calcEmployeeFinanceSummary(employee, month)

			return {
				employeeId: employee.id,
				fullName: employee.fullName,
				roleLabel:
					positionNameById.get(employee.positionId) ??
					EMPLOYEE_ROLE_LABEL[employee.role],
				salary: employee.salary,
				advancesThisMonth: summary.advancesThisMonth,
				bonusesThisMonth: summary.bonusesThisMonth,
				amountToPay: summary.amountToPay,
			}
		})
		.sort((a, b) => a.fullName.localeCompare(b.fullName, 'ru'))
}
