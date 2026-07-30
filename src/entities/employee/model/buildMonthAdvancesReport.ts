/**
 * Авансы сотрудников за месяц — собирает записи из EmployeeFull.advances по всем сотрудникам
 * (переиспользует advancesInMonth из calcEmployeeFinance.ts). Сама фиксация аванса уже есть
 * (addEmployeeAdvanceAction) — здесь только чтение/агрегация для отчёта директора. В будущем
 * фиксация через Telegram-бота будет писать в то же поле, этот отчёт не изменится.
 */

import { advancesInMonth } from './calcEmployeeFinance'
import type { EmployeeFull } from './types'

export type MonthAdvanceRow = {
	advanceId: string
	employeeId: string
	employeeName: string
	amount: number
	issuedAt: string
	note?: string
}

export function buildMonthAdvancesReport(
	employees: EmployeeFull[],
	month: string,
): MonthAdvanceRow[] {
	const rows: MonthAdvanceRow[] = []

	for (const employee of employees) {
		for (const advance of advancesInMonth(employee.advances, month)) {
			rows.push({
				advanceId: advance.id,
				employeeId: employee.id,
				employeeName: employee.fullName,
				amount: advance.amount,
				issuedAt: advance.issuedAt,
				note: advance.note,
			})
		}
	}

	return rows.sort((a, b) => b.issuedAt.localeCompare(a.issuedAt))
}
