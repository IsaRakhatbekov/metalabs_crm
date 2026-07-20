/** Таблица должников. */

import Link from 'next/link'
import styles from './page.module.scss'

export type DirectorDebtorRow = {
	paymentId: string
	studentId: string
	fullName: string
	phone: string
	date: string
	dateLabel: string
}

type DirectorStudentsDebtorsTableProps = {
	rows: DirectorDebtorRow[]
}

export function DirectorStudentsDebtorsTable({
	rows,
}: DirectorStudentsDebtorsTableProps) {
	return (
		<div className={styles.tableFrame}>
			<table className={styles.debtorsTable}>
				<thead>
					<tr>
						<th scope='col'>№</th>
						<th scope='col'>Имя</th>
						<th scope='col'>Телефон</th>
						<th scope='col'>Статус оплаты</th>
						<th scope='col'>Дата оплаты</th>
					</tr>
				</thead>
				<tbody>
					{rows.map((row, index) => (
						<tr key={row.paymentId}>
							<td className={styles.tableIndex}>{index + 1}</td>
							<td>
								<Link
									href={`/director/students/${row.studentId}`}
									className={styles.debtorNameLink}
								>
									{row.fullName}
								</Link>
							</td>
							<td>
								<Link
									href={`/director/students/${row.studentId}`}
									className={styles.debtorCellLink}
								>
									{row.phone}
								</Link>
							</td>
							<td>
								<span className={styles.debtorBadge}>Должен</span>
							</td>
							<td>
								<Link
									href={`/director/students/${row.studentId}`}
									className={styles.debtorCellLink}
								>
									{row.dateLabel}
								</Link>
							</td>
						</tr>
					))}
				</tbody>
			</table>
		</div>
	)
}
