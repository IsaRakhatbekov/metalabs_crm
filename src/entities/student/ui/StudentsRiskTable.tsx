/** Таблица риска по учёбе для раздела студентов. */

import Link from 'next/link'
import type { StudentsRiskRow } from '../model/buildStudentsDashboard'
import styles from './StudentsRiskTable.module.scss'

type StudentsRiskTableProps = {
	rows: StudentsRiskRow[]
	studentProfileBasePath: string
}

export function StudentsRiskTable({
	rows,
	studentProfileBasePath,
}: StudentsRiskTableProps) {
	return (
		<div className={styles.tableFrame}>
			<table className={styles.table}>
				<thead>
					<tr>
						<th scope='col'>№</th>
						<th scope='col'>Студент</th>
						<th scope='col'>Группа</th>
						<th scope='col'>Посещаемость</th>
						<th scope='col'>ДЗ</th>
						<th scope='col'>Экзамены</th>
						<th scope='col'>Уровень</th>
					</tr>
				</thead>
				<tbody>
					{rows.map((row, index) => (
						<tr key={row.studentId}>
							<td className={styles.tableIndex}>{index + 1}</td>
							<td>
								<Link
									href={`${studentProfileBasePath}/${row.studentId}`}
									className={styles.nameLink}
								>
									{row.fullName}
								</Link>
							</td>
							<td>{row.groupName}</td>
							<td>{row.attendancePercent}%</td>
							<td>{row.homeworkPercent}%</td>
							<td>{row.examPercent}%</td>
							<td>
								<span
									className={[
										styles.badge,
										row.level === 'critical'
											? styles.badgeCritical
											: styles.badgeStruggling,
									].join(' ')}
								>
									{row.levelLabel}
								</span>
							</td>
						</tr>
					))}
				</tbody>
			</table>
		</div>
	)
}
