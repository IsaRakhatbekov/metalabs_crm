/** Таблица рейтинга группы: место, имя, посещаемость, ДЗ, общий балл. */

import type { GroupRatingRow } from '../model/buildGroupRating'
import styles from './GroupRatingTable.module.scss'

type GroupRatingTableProps = {
	rows: GroupRatingRow[]
	/** Подсветить строку конкретного студента (страница самого студента) */
	highlightStudentId?: string
}

export function GroupRatingTable({
	rows,
	highlightStudentId,
}: GroupRatingTableProps) {
	if (rows.length === 0) {
		return <p className={styles.empty}>В группе нет активных студентов</p>
	}

	return (
		<div className={styles.tableFrame}>
			<table className={styles.table}>
				<thead>
					<tr>
						<th scope='col'>Место</th>
						<th scope='col'>Студент</th>
						<th scope='col'>Посещаемость</th>
						<th scope='col'>ДЗ</th>
						<th scope='col'>Балл</th>
					</tr>
				</thead>
				<tbody>
					{rows.map(row => (
						<tr
							key={row.studentId}
							className={
								row.studentId === highlightStudentId ? styles.highlight : undefined
							}
						>
							<td className={styles.placeCell}>{row.place}</td>
							<td>{row.fullName}</td>
							<td>{row.attendancePercent}%</td>
							<td>{row.homeworkPercent}%</td>
							<td className={styles.scoreCell}>{row.score}</td>
						</tr>
					))}
				</tbody>
			</table>
		</div>
	)
}
