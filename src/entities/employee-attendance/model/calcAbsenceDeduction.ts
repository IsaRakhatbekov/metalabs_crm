/** Агрегация записей отсутствий по сотруднику/месяцу — вычет и доплата за замену. */

import type { AbsenceRecordFull } from './types'

function monthKey(isoDate: string): string {
	return isoDate.slice(0, 7)
}

/** Запись относится к месяцу своей даты начала (dateFrom) — упрощение для отчётов. */
export function absencesInMonth(
	records: AbsenceRecordFull[],
	employeeId: string,
	month: string,
): AbsenceRecordFull[] {
	return records.filter(
		record => record.employeeId === employeeId && monthKey(record.dateFrom) === month,
	)
}

export function sumDeductionInMonth(
	records: AbsenceRecordFull[],
	employeeId: string,
	month: string,
): number {
	return absencesInMonth(records, employeeId, month).reduce(
		(sum, record) => sum + record.deductionAmount,
		0,
	)
}

/** Доплата этому сотруднику за то, что он кого-то заменял в этом месяце. */
export function sumSubstituteBonusInMonth(
	records: AbsenceRecordFull[],
	substituteEmployeeId: string,
	month: string,
): number {
	return records
		.filter(
			record =>
				record.substituteEmployeeId === substituteEmployeeId &&
				monthKey(record.dateFrom) === month,
		)
		.reduce((sum, record) => sum + record.substituteBonusAmount, 0)
}

/** Карта employeeId → сумма вычета за месяц, для builder-функций отчётов (buildMonthEmployeeFinanceReport). */
export function buildDeductionsByEmployeeId(
	records: AbsenceRecordFull[],
	month: string,
): Map<string, number> {
	const map = new Map<string, number>()
	for (const record of records) {
		if (monthKey(record.dateFrom) !== month) continue
		map.set(record.employeeId, (map.get(record.employeeId) ?? 0) + record.deductionAmount)
	}
	return map
}

/** Сумма надбавок за доп. занятия этого сотрудника за месяц. */
export function sumExtraLessonsInMonth(
	records: AbsenceRecordFull[],
	employeeId: string,
	month: string,
): number {
	return records
		.filter(
			record =>
				record.employeeId === employeeId &&
				record.type === 'extra-lesson' &&
				monthKey(record.dateFrom) === month,
		)
		.reduce((sum, record) => sum + record.extraLessonAmount, 0)
}

/** Карта employeeId → сумма доп. занятий за месяц, для buildMonthEmployeeFinanceReport. */
export function buildExtraLessonsByEmployeeId(
	records: AbsenceRecordFull[],
	month: string,
): Map<string, number> {
	const map = new Map<string, number>()
	for (const record of records) {
		if (record.type !== 'extra-lesson' || monthKey(record.dateFrom) !== month) continue
		map.set(
			record.employeeId,
			(map.get(record.employeeId) ?? 0) + record.extraLessonAmount,
		)
	}
	return map
}
