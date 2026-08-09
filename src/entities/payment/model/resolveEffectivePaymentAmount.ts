/** Актуальная плановая сумма оплаты студента на месяц. */

import type { PaymentFull } from './types'

export type PaymentAmountSource = 'schedule' | 'temp' | 'group' | 'individual'

export type ResolvedPaymentAmount = {
	amount: number
	source: PaymentAmountSource
	/** YYYY-MM, если сейчас действует временная скидка */
	tempUntilMonth: string | null
}

function monthKeyFromDate(isoDate: string): string {
	return isoDate.slice(0, 7)
}

/** Добавить N месяцев к YYYY-MM. */
export function addMonthsToMonthKey(monthKey: string, monthsToAdd: number): string {
	const [yearStr, monthStr] = monthKey.split('-')
	const year = Number(yearStr)
	const month = Number(monthStr)
	if (!Number.isInteger(year) || !Number.isInteger(month)) return monthKey

	const date = new Date(year, month - 1 + monthsToAdd, 1)
	return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

/**
 * Последний месяц временной скидки включительно.
 * С сегодняшнего месяца, на durationMonths месяцев: 2 → текущий + следующий.
 */
export function calcTempUntilMonth(
	asOfDate: string,
	durationMonths: number,
): string {
	const months = Math.max(1, Math.floor(durationMonths))
	return addMonthsToMonthKey(monthKeyFromDate(asOfDate), months - 1)
}

export function isTempDiscountActive(
	payment: Pick<PaymentFull, 'tempAmount' | 'tempUntilMonth'>,
	asOfMonth: string,
): boolean {
	return (
		payment.tempAmount != null &&
		payment.tempAmount > 0 &&
		payment.tempUntilMonth != null &&
		asOfMonth <= payment.tempUntilMonth
	)
}

/**
 * Плановая сумма на месяц asOfMonth (YYYY-MM) или дату asOfDate (YYYY-MM-DD).
 * 1) строка индивидуального графика на этот месяц, если есть
 * 2) иначе временная скидка, если месяц ≤ tempUntilMonth
 * 3) иначе цена группы, если followsGroupPrice и groupPrice задан
 * 4) иначе amount (постоянная индивидуальная / кэш плана группы)
 */
export function resolveEffectivePaymentAmount(
	payment: Pick<
		PaymentFull,
		'amount' | 'followsGroupPrice' | 'tempAmount' | 'tempUntilMonth' | 'schedule'
	>,
	groupPrice: number | null | undefined,
	asOf: string,
): ResolvedPaymentAmount {
	const asOfMonth = asOf.length === 7 ? asOf : monthKeyFromDate(asOf)

	const scheduleItem = payment.schedule?.find(item => item.month === asOfMonth)
	if (scheduleItem) {
		return {
			amount: scheduleItem.amount,
			source: 'schedule',
			tempUntilMonth: null,
		}
	}

	if (isTempDiscountActive(payment, asOfMonth)) {
		return {
			amount: payment.tempAmount as number,
			source: 'temp',
			tempUntilMonth: payment.tempUntilMonth,
		}
	}

	if (payment.followsGroupPrice && groupPrice != null && groupPrice > 0) {
		return {
			amount: groupPrice,
			source: 'group',
			tempUntilMonth: null,
		}
	}

	return {
		amount: payment.amount,
		source: payment.followsGroupPrice ? 'group' : 'individual',
		tempUntilMonth: null,
	}
}
