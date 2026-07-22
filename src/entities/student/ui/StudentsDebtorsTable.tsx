/** Таблица должников для раздела студентов. */

import Link from 'next/link'
import type { StudentsDebtorRow } from '../model/buildStudentsDashboard'
import styles from './StudentsDebtorsTable.module.scss'

type StudentsDebtorsTableProps = {
	rows: StudentsDebtorRow[]
	studentProfileBasePath: string
}

export function StudentsDebtorsTable({
	rows,
	studentProfileBasePath,
}: StudentsDebtorsTableProps) {
	return (
		<div className={styles.tableFrame}>
			<table className={styles.table}>
				<thead>
					<tr>
						<th scope='col'>№</th>
						<th scope='col'>Имя</th>
						<th scope='col'>Телефон</th>
						<th scope='col'>Дата оплаты</th>
						<th scope='col'>Статус оплаты</th>
					</tr>
				</thead>
				<tbody>
					{rows.map((row, index) => {
						const href = `${studentProfileBasePath}/${row.studentId}`

						return (
							<tr key={row.paymentId}>
								<td className={styles.tableIndex}>{index + 1}</td>
								<td>
									<Link href={href} className={styles.nameLink}>
										{row.fullName}
									</Link>
								</td>
								<td>
									<Link href={href} className={styles.cellLink}>
										{row.phone}
									</Link>
								</td>
								<td>
									<Link href={href} className={styles.cellLink}>
										{row.dateLabel}
									</Link>
								</td>
								<td>
									<span className={styles.badge}>Должен</span>
								</td>
							</tr>
						)
					})}
				</tbody>
			</table>
		</div>
	)
}
