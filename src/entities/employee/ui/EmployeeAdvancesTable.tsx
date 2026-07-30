/** Таблица авансов сотрудников за месяц — только просмотр, фиксация уже есть на карточке сотрудника. */

import Link from 'next/link'
import type { MonthAdvanceRow } from '../model/buildMonthAdvancesReport'
import styles from './EmployeeAdvancesTable.module.scss'

type EmployeeAdvancesTableProps = {
	rows: MonthAdvanceRow[]
	/** Базовый путь карточки сотрудника, напр. /director/employees */
	employeeBasePath: string
}

function formatMoney(amount: number): string {
	return `${amount.toLocaleString('ru-RU')} сом`
}

function formatRuDate(value: string): string {
	const [year, month, day] = value.split('-')
	if (!year || !month || !day) return value
	return `${day}.${month}.${year}`
}

export function EmployeeAdvancesTable({
	rows,
	employeeBasePath,
}: EmployeeAdvancesTableProps) {
	if (rows.length === 0) {
		return <p className={styles.empty}>Авансов в этом месяце ещё не было</p>
	}

	return (
		<div className={styles.tableFrame}>
			<table className={styles.table}>
				<thead>
					<tr>
						<th scope='col'>№</th>
						<th scope='col'>Сотрудник</th>
						<th scope='col'>Сумма</th>
						<th scope='col'>Дата</th>
						<th scope='col'>Комментарий</th>
					</tr>
				</thead>
				<tbody>
					{rows.map((row, index) => (
						<tr key={row.advanceId}>
							<td className={styles.index}>{index + 1}</td>
							<td>
								<Link
									href={`${employeeBasePath}/${row.employeeId}`}
									className={styles.nameLink}
								>
									{row.employeeName}
								</Link>
							</td>
							<td className={styles.amount}>{formatMoney(row.amount)}</td>
							<td className={styles.date}>{formatRuDate(row.issuedAt)}</td>
							<td className={styles.note}>{row.note || '—'}</td>
						</tr>
					))}
				</tbody>
			</table>
		</div>
	)
}
