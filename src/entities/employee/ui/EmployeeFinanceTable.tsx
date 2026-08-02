/** Таблица оклад/авансы/премии/к выплате по сотрудникам за месяц. */

import Link from 'next/link'
import type { MonthEmployeeFinanceRow } from '../model/buildMonthEmployeeFinanceReport'
import styles from './EmployeeFinanceTable.module.scss'

type EmployeeFinanceTableProps = {
	rows: MonthEmployeeFinanceRow[]
	/** Базовый путь карточки сотрудника, напр. /director/employees */
	employeeBasePath: string
}

function formatMoney(amount: number): string {
	return `${amount.toLocaleString('ru-RU')} сом`
}

export function EmployeeFinanceTable({
	rows,
	employeeBasePath,
}: EmployeeFinanceTableProps) {
	if (rows.length === 0) {
		return <p className={styles.empty}>Сотрудников пока нет</p>
	}

	return (
		<div className={styles.tableFrame}>
			<table className={styles.table}>
				<thead>
					<tr>
						<th scope='col'>№</th>
						<th scope='col'>Сотрудник</th>
						<th scope='col'>Роль</th>
						<th scope='col'>Оклад</th>
						<th scope='col'>Авансы за месяц</th>
						<th scope='col'>Премии за месяц</th>
						<th scope='col'>К выплате</th>
					</tr>
				</thead>
				<tbody>
					{rows.map((row, index) => (
						<tr key={row.employeeId}>
							<td className={styles.index}>{index + 1}</td>
							<td>
								<Link
									href={`${employeeBasePath}/${row.employeeId}`}
									className={styles.nameLink}
								>
									{row.fullName}
								</Link>
							</td>
							<td className={styles.role}>{row.roleLabel}</td>
							<td className={styles.amount}>{formatMoney(row.salary)}</td>
							<td className={styles.amount}>
								{row.advancesThisMonth > 0
									? formatMoney(row.advancesThisMonth)
									: '—'}
							</td>
							<td className={styles.amount}>
								{row.bonusesThisMonth > 0
									? formatMoney(row.bonusesThisMonth)
									: '—'}
							</td>
							<td className={styles.amountToPay}>
								{formatMoney(row.amountToPay)}
							</td>
						</tr>
					))}
				</tbody>
			</table>
		</div>
	)
}
