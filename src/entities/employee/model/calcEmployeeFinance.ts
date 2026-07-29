/** Расчёты по окладу и авансам сотрудника. */

import type { AdvanceRecord, EmployeeFull } from './types'

function monthKey(isoDate: string): string {
	return isoDate.slice(0, 7)
}

export function sumAdvances(advances: AdvanceRecord[]): number {
	return advances.reduce((sum, item) => sum + item.amount, 0)
}

export function advancesInMonth(
	advances: AdvanceRecord[],
	month: string,
): AdvanceRecord[] {
	return advances.filter(item => monthKey(item.issuedAt) === month)
}

export function sumAdvancesInMonth(
	advances: AdvanceRecord[],
	month: string,
): number {
	return sumAdvances(advancesInMonth(advances, month))
}

/** Сколько выплатить в этом месяце: оклад − авансы месяца (не ниже 0). */
export function calcAmountToPay(salary: number, advancesThisMonth: number): number {
	return Math.max(0, salary - advancesThisMonth)
}

export type EmployeeFinanceSummary = {
	advancesTotal: number
	advancesThisMonth: number
	amountToPay: number
	monthAdvances: AdvanceRecord[]
}

export function calcEmployeeFinanceSummary(
	employee: Pick<EmployeeFull, 'salary' | 'advances'>,
	asOfMonth: string,
): EmployeeFinanceSummary {
	const monthAdvances = advancesInMonth(employee.advances, asOfMonth)
	const advancesThisMonth = sumAdvances(monthAdvances)

	return {
		advancesTotal: sumAdvances(employee.advances),
		advancesThisMonth,
		amountToPay: calcAmountToPay(employee.salary, advancesThisMonth),
		monthAdvances,
	}
}
