/** Таблица риска по учёбе. */

import Link from 'next/link'
import styles from './page.module.scss'

export type DirectorRiskTableRow = {
	studentId: string
	fullName: string
	groupName: string
	attendancePercent: number
	homeworkPercent: number
	examPercent: number
	level: 'struggling' | 'critical'
	levelLabel: string
}

type DirectorStudentsRiskTableProps = {
	rows: DirectorRiskTableRow[]
}

export function DirectorStudentsRiskTable({
	rows,
}: DirectorStudentsRiskTableProps) {
	return (
		<div className={styles.tableFrame}>
			<table className={styles.riskTable}>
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
									href={`/director/students/${row.studentId}`}
									className={styles.riskNameLink}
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
										styles.riskBadge,
										row.level === 'critical'
											? styles.riskBadgeCritical
											: styles.riskBadgeStruggling,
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
