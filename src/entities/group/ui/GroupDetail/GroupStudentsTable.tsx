'use client'

/** Таблица студентов группы с уровнем риска. */

import { useRouter } from 'next/navigation'
import type { StudyRiskLevel } from '@/entities/homework'
import type { GroupStudentRow } from '../../model/buildGroupStudentRows'
import { formatGroupPrice } from '../../model/formatGroupPrice'
import styles from './GroupDetail.module.scss'

type GroupStudentsTableProps = {
	rows: GroupStudentRow[]
	/** Базовый путь профиля, напр. /director/students */
	studentsBasePath: string
}

const LEVEL_CLASS: Record<StudyRiskLevel, string> = {
	ok: styles.levelBadgeOk,
	struggling: styles.levelBadgeStruggling,
	critical: styles.levelBadgeCritical,
}

export function GroupStudentsTable({
	rows,
	studentsBasePath,
}: GroupStudentsTableProps) {
	const router = useRouter()
	const base = studentsBasePath.replace(/\/$/, '')

	return (
		<div className={styles.tableFrame}>
			<table className={styles.studentsTable}>
				<thead>
					<tr>
						<th scope='col'>№</th>
						<th scope='col'>Студент</th>
						<th scope='col'>Оплата / мес</th>
						<th scope='col'>Посещаемость</th>
						<th scope='col'>ДЗ</th>
						<th scope='col'>Экзамены</th>
						<th scope='col'>Уровень</th>
					</tr>
				</thead>
				<tbody>
					{rows.map((row, index) => {
						const href = `${base}/${row.studentId}`

						return (
							<tr
								key={row.studentId}
								className={styles.studentRow}
								tabIndex={0}
								role='link'
								aria-label={`Открыть студента ${row.fullName}`}
								onClick={() => {
									router.push(href)
								}}
								onKeyDown={event => {
									if (event.key === 'Enter' || event.key === ' ') {
										event.preventDefault()
										router.push(href)
									}
								}}
							>
								<td className={styles.tableIndex}>{index + 1}</td>
								<td className={styles.studentName}>{row.fullName}</td>
								<td className={styles.paymentCell}>
									{formatGroupPrice(row.monthlyAmount)}
								</td>
								<td>{row.attendancePercent}%</td>
								<td>{row.homeworkPercent}%</td>
								<td>{row.examPercent}%</td>
								<td>
									<span
										className={[
											styles.levelBadge,
											LEVEL_CLASS[row.level],
										].join(' ')}
									>
										{row.levelLabel}
									</span>
								</td>
							</tr>
						)
					})}
				</tbody>
			</table>
		</div>
	)
}
