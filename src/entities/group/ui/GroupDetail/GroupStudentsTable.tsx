'use client'

/** Таблица студентов группы с успеваемостью. */

import { useRouter } from 'next/navigation'
import type { StudentStatus } from '@/entities/student'
import type { GroupStudentRow } from '../../model/buildGroupStudentRows'
import { formatGroupPrice } from '../../model/formatGroupPrice'
import styles from './GroupDetail.module.scss'

const NON_ACTIVE_STATUS_LABEL: Partial<Record<StudentStatus, string>> = {
	completed: 'Завершил курс',
	expelled: 'Отчислен',
}

type GroupStudentsTableProps = {
	rows: GroupStudentRow[]
	/** Базовый путь профиля, напр. /director/students */
	studentsBasePath: string
	/** Показывать колонку «Оплата / мес» — по умолчанию да, у ментора/саппорта скрываем. */
	showPayment?: boolean
}

export function GroupStudentsTable({
	rows,
	studentsBasePath,
	showPayment = true,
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
						{showPayment ? <th scope='col'>Оплата / мес</th> : null}
						<th scope='col'>Посещаемость</th>
						<th scope='col'>ДЗ</th>
						<th scope='col'>Экзамены</th>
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
								<td className={styles.studentName}>
									{row.fullName}
									{NON_ACTIVE_STATUS_LABEL[row.status] ? (
										<span className={styles.studentStatusBadge}>
											{NON_ACTIVE_STATUS_LABEL[row.status]}
										</span>
									) : null}
								</td>
								{showPayment ? (
									<td className={styles.paymentCell}>
										{formatGroupPrice(row.monthlyAmount)}
									</td>
								) : null}
								<td>
									{row.attendanceCounts.total === 0
										? '—'
										: `${row.attendanceCounts.present}/${row.attendanceCounts.total}`}
								</td>
								<td>
									{row.homeworkCounts.max === 0
										? '—'
										: `${row.homeworkCounts.earned}/${row.homeworkCounts.max}`}
								</td>
								<td>
									{row.examCounts.max === 0
										? '—'
										: `${row.examCounts.earned}/${row.examCounts.max}`}
								</td>
							</tr>
						)
					})}
				</tbody>
			</table>
		</div>
	)
}
