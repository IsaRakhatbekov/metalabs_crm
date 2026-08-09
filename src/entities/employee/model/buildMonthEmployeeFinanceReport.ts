/**
 * Полная финансовая сводка по сотрудникам за месяц: оклад/сдельные выплаты,
 * авансы, вычеты за пропуски, премии за выполненные планы, итог к выплате
 * (переиспользует calcEmployeeFinanceSummary). В отличие от оплат студентов,
 * у оклада нет статуса "оплачено/ожидает" — это просто факты за месяц.
 */

import { calcEmployeeFinanceSummary } from './calcEmployeeFinance'
import { EMPLOYEE_ROLE_LABEL } from './buildEmployeeDirectoryRows'
import type { EmployeeFull, SalaryType } from './types'

export type MonthEmployeeFinanceRow = {
	employeeId: string
	fullName: string
	roleLabel: string
	salaryType: SalaryType
	salary: number | null
	absenceDeductionThisMonth: number
	extraLessonsThisMonth: number
	pieceWorkThisMonth: number
	advancesThisMonth: number
	bonusesThisMonth: number
	amountToPay: number
}

/**
 * absenceDeductionsByEmployeeId/extraLessonsByEmployeeId — считаются снаружи по
 * entities/employee-attendance (эта сущность нарочно не импортируется сюда,
 * чтобы не тянуть её в employee — просто готовые карты employeeId → сумма).
 */
export function buildMonthEmployeeFinanceReport(
	employees: EmployeeFull[],
	month: string,
	positionNameById: Map<string, string> = new Map(),
	absenceDeductionsByEmployeeId: Map<string, number> = new Map(),
	extraLessonsByEmployeeId: Map<string, number> = new Map(),
): MonthEmployeeFinanceRow[] {
	return employees
		.map(employee => {
			const absenceDeductionThisMonth =
				absenceDeductionsByEmployeeId.get(employee.id) ?? 0
			const extraLessonsThisMonth = extraLessonsByEmployeeId.get(employee.id) ?? 0
			const summary = calcEmployeeFinanceSummary(employee, month, {
				absenceDeductionThisMonth,
				extraLessonsThisMonth,
			})

			return {
				employeeId: employee.id,
				fullName: employee.fullName,
				roleLabel:
					positionNameById.get(employee.positionId) ??
					EMPLOYEE_ROLE_LABEL[employee.role],
				salaryType: employee.salaryType,
				salary: employee.salary,
				absenceDeductionThisMonth: summary.absenceDeductionThisMonth,
				extraLessonsThisMonth: summary.extraLessonsThisMonth,
				pieceWorkThisMonth: summary.pieceWorkThisMonth,
				advancesThisMonth: summary.advancesThisMonth,
				bonusesThisMonth: summary.bonusesThisMonth,
				amountToPay: summary.amountToPay,
			}
		})
		.sort((a, b) => a.fullName.localeCompare(b.fullName, 'ru'))
}
