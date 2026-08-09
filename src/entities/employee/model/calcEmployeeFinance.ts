/** Расчёты по окладу, авансам, сдельным выплатам и премиям сотрудника. */

import type {
	AdvanceRecord,
	EmployeeFull,
	EmployeePlan,
	PieceWorkPaymentRecord,
	SalaryType,
} from './types'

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

export function sumPieceWorkPayments(payments: PieceWorkPaymentRecord[]): number {
	return payments.reduce((sum, item) => sum + item.amount, 0)
}

export function pieceWorkPaymentsInMonth(
	payments: PieceWorkPaymentRecord[],
	month: string,
): PieceWorkPaymentRecord[] {
	return payments.filter(item => monthKey(item.paidAt) === month)
}

export function sumPieceWorkPaymentsInMonth(
	payments: PieceWorkPaymentRecord[],
	month: string,
): number {
	return sumPieceWorkPayments(pieceWorkPaymentsInMonth(payments, month))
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

export type CalcAmountToPayParams = {
	salaryType: SalaryType
	/** Оклад — не участвует для 'piece' */
	salary: number | null
	advancesThisMonth: number
	bonusesThisMonth?: number
	/** Вычет за пропуски (прогул/отгул без содержания) — только для 'lesson'/'workday' */
	absenceDeductionThisMonth?: number
	/** Сумма сдельных выплат за месяц — только для 'piece' */
	pieceWorkThisMonth?: number
	/** Надбавка за доп. занятия сверх расписания за месяц — только для 'lesson' */
	extraLessonsThisMonth?: number
}

/**
 * Сколько выплатить в этом месяце:
 * - lesson: оклад − вычет за пропуски − авансы + премии + доп. занятия
 * - workday: оклад − вычет за пропуски − авансы + премии
 * - piece: сумма сдельных выплат − авансы + премии
 * Не ниже 0.
 */
export function calcAmountToPay(params: CalcAmountToPayParams): number {
	const bonuses = params.bonusesThisMonth ?? 0

	if (params.salaryType === 'piece') {
		return Math.max(
			0,
			(params.pieceWorkThisMonth ?? 0) - params.advancesThisMonth + bonuses,
		)
	}

	const base = params.salary ?? 0
	const deduction = params.absenceDeductionThisMonth ?? 0
	const extraLessons =
		params.salaryType === 'lesson' ? (params.extraLessonsThisMonth ?? 0) : 0
	return Math.max(0, base - deduction - params.advancesThisMonth + bonuses + extraLessons)
}

export type EmployeeFinanceSummary = {
	advancesTotal: number
	advancesThisMonth: number
	bonusesThisMonth: number
	pieceWorkTotal: number
	pieceWorkThisMonth: number
	absenceDeductionThisMonth: number
	extraLessonsThisMonth: number
	amountToPay: number
	monthAdvances: AdvanceRecord[]
	monthFulfilledPlans: EmployeePlan[]
	monthPieceWorkPayments: PieceWorkPaymentRecord[]
}

export type CalcEmployeeFinanceSummaryExtra = {
	/** Вычет за пропуски за месяц — считается снаружи по entities/employee-attendance */
	absenceDeductionThisMonth?: number
	/** Доплата за замену коллеги — считается снаружи по entities/employee-attendance, входит в премии */
	substituteBonusThisMonth?: number
	/** Надбавка за доп. занятия за месяц — считается снаружи по entities/employee-attendance */
	extraLessonsThisMonth?: number
}

export function calcEmployeeFinanceSummary(
	employee: Pick<
		EmployeeFull,
		'salaryType' | 'salary' | 'advances' | 'plans' | 'pieceWorkPayments'
	>,
	asOfMonth: string,
	extra: CalcEmployeeFinanceSummaryExtra = {},
): EmployeeFinanceSummary {
	const monthAdvances = advancesInMonth(employee.advances, asOfMonth)
	const advancesThisMonth = sumAdvances(monthAdvances)
	const monthFulfilledPlans = fulfilledPlansInMonth(employee.plans, asOfMonth)
	const bonusesThisMonth =
		sumFulfilledBonusesInMonth(employee.plans, asOfMonth) +
		(extra.substituteBonusThisMonth ?? 0)
	const monthPieceWorkPayments = pieceWorkPaymentsInMonth(
		employee.pieceWorkPayments,
		asOfMonth,
	)
	const pieceWorkThisMonth = sumPieceWorkPayments(monthPieceWorkPayments)
	const absenceDeductionThisMonth = extra.absenceDeductionThisMonth ?? 0
	const extraLessonsThisMonth = extra.extraLessonsThisMonth ?? 0

	return {
		advancesTotal: sumAdvances(employee.advances),
		advancesThisMonth,
		bonusesThisMonth,
		pieceWorkTotal: sumPieceWorkPayments(employee.pieceWorkPayments),
		pieceWorkThisMonth,
		absenceDeductionThisMonth,
		extraLessonsThisMonth,
		amountToPay: calcAmountToPay({
			salaryType: employee.salaryType,
			salary: employee.salary,
			advancesThisMonth,
			bonusesThisMonth,
			absenceDeductionThisMonth,
			pieceWorkThisMonth,
			extraLessonsThisMonth,
		}),
		monthAdvances,
		monthFulfilledPlans,
		monthPieceWorkPayments,
	}
}
