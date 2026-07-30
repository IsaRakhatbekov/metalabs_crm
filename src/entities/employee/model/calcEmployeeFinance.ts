/** Расчёты по окладу, авансам и премиям сотрудника. */

import type { AdvanceRecord, EmployeeFull, EmployeePlan } from './types'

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

/** Выполненные в этом месяце планы (по дате выполнения). */
export function fulfilledPlansInMonth(
	plans: EmployeePlan[],
	month: string,
): EmployeePlan[] {
	return plans.filter(
		plan => plan.status === 'fulfilled' && plan.fulfilledAt && monthKey(plan.fulfilledAt) === month,
	)
}

export function sumFulfilledBonusesInMonth(
	plans: EmployeePlan[],
	month: string,
): number {
	return fulfilledPlansInMonth(plans, month).reduce(
		(sum, plan) => sum + plan.bonusAmount,
		0,
	)
}

/** Сколько выплатить в этом месяце: оклад − авансы месяца + премии за выполненные планы (не ниже 0). */
export function calcAmountToPay(
	salary: number,
	advancesThisMonth: number,
	bonusesThisMonth = 0,
): number {
	return Math.max(0, salary - advancesThisMonth + bonusesThisMonth)
}

export type EmployeeFinanceSummary = {
	advancesTotal: number
	advancesThisMonth: number
	bonusesThisMonth: number
	amountToPay: number
	monthAdvances: AdvanceRecord[]
	monthFulfilledPlans: EmployeePlan[]
}

export function calcEmployeeFinanceSummary(
	employee: Pick<EmployeeFull, 'salary' | 'advances' | 'plans'>,
	asOfMonth: string,
): EmployeeFinanceSummary {
	const monthAdvances = advancesInMonth(employee.advances, asOfMonth)
	const advancesThisMonth = sumAdvances(monthAdvances)
	const monthFulfilledPlans = fulfilledPlansInMonth(employee.plans, asOfMonth)
	const bonusesThisMonth = sumFulfilledBonusesInMonth(employee.plans, asOfMonth)

	return {
		advancesTotal: sumAdvances(employee.advances),
		advancesThisMonth,
		bonusesThisMonth,
		amountToPay: calcAmountToPay(employee.salary, advancesThisMonth, bonusesThisMonth),
		monthAdvances,
		monthFulfilledPlans,
	}
}
