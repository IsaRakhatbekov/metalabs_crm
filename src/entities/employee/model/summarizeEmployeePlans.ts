/** Сводка планов сотрудника: сколько активных/выполнено, активные — по дедлайну. */

import type { EmployeePlan } from './types'

export type EmployeePlansSummary = {
	activeCount: number
	fulfilledCount: number
	/** Активные планы, ближайший дедлайн — первым. */
	activePlans: EmployeePlan[]
}

export function summarizeEmployeePlans(
	plans: EmployeePlan[],
): EmployeePlansSummary {
	const activePlans = plans
		.filter(plan => plan.status === 'active')
		.sort((a, b) => a.deadline.localeCompare(b.deadline))

	return {
		activeCount: activePlans.length,
		fulfilledCount: plans.filter(plan => plan.status === 'fulfilled').length,
		activePlans,
	}
}
