/** Отчёт по группе: прогресс, метрики, риск, допуск, оплаты. */

import Link from 'next/link'
import {
	buildGroupStudentRows,
	calcGroupStats,
	getGroupById,
	getGroups,
	GROUP_STATUS_LABEL,
} from '@/entities/group'
import {
	DEFAULT_ADMISSION_THRESHOLD,
	getHomeworksByGroupId,
} from '@/entities/homework'
import {
	calcGroupCourseProgress,
	getLessonsByGroupId,
} from '@/entities/lesson'
import { calcMonthPaymentBuckets, getPayments } from '@/entities/payment'
import { getStudents } from '@/entities/student'
import { BackLink } from '@/shared/ui/BackLink'
import { ReportEntitySelect } from '../ReportEntitySelect'
import styles from '../page.module.scss'

function todayValue(): string {
	const now = new Date()
	const y = now.getFullYear()
	const m = String(now.getMonth() + 1).padStart(2, '0')
	const d = String(now.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

function formatMoney(amount: number): string {
	return `${amount.toLocaleString('ru-RU')} сом`
}

type PageProps = {
	searchParams: Promise<{ groupId?: string }>
}

export default async function DirectorGroupReportPage({ searchParams }: PageProps) {
	const { groupId = '' } = await searchParams
	const today = todayValue()
	const groups = await getGroups()
	const groupOptions = groups
		.slice()
		.sort((a, b) => a.name.localeCompare(b.name, 'ru'))
		.map(group => ({ value: group.id, label: group.name }))

	const group = groupId ? await getGroupById(groupId) : null

	let body = <p className={styles.empty}>Выберите группу</p>

	if (group) {
		const [allStudents, lessons, homeworks, payments] = await Promise.all([
			getStudents(),
			getLessonsByGroupId(group.id),
			getHomeworksByGroupId(group.id),
			getPayments(),
		])

		const students = allStudents.filter(
			student => student.groupId === group.id,
		)
		const studentIds = new Set(students.map(student => student.id))
		const stats = calcGroupStats(students, lessons, homeworks)
		const progress = calcGroupCourseProgress(
			group.plannedLessonsCount,
			lessons,
		)
		const rows = buildGroupStudentRows(students, lessons, homeworks)
		const admittedCount = rows.filter(
			row =>
				row.attendancePercent >= DEFAULT_ADMISSION_THRESHOLD &&
				row.homeworkPercent >= DEFAULT_ADMISSION_THRESHOLD &&
				row.examPercent >= DEFAULT_ADMISSION_THRESHOLD,
		).length
		const riskCount = rows.filter(row => row.level !== 'ok').length

		const buckets = calcMonthPaymentBuckets(
			payments.filter(payment => studentIds.has(payment.studentId)),
			today,
		)

		const summary = [
			{ label: 'Студенты', value: students.length },
			{ label: 'Прогресс', value: `${progress}%` },
			{ label: 'Посещаемость', value: `${stats.attendancePercent}%` },
			{ label: 'ДЗ', value: `${stats.homeworkPercent}%` },
			{ label: 'Экзамены', value: `${stats.examPercent}%` },
			{ label: 'На допуске', value: admittedCount },
			{ label: 'В риске', value: riskCount },
			{ label: 'Должники', value: buckets.overdue.studentCount },
		]

		body = (
			<>
				<div className={styles.summaryGrid}>
					{summary.map(item => (
						<div key={item.label} className={styles.summaryCard}>
							<span className={styles.summaryLabel}>{item.label}</span>
							<span className={styles.summaryValue}>{item.value}</span>
						</div>
					))}
				</div>

				<section className={styles.panel}>
					<div className={styles.panelHead}>
						<h2 className={styles.panelTitle}>{group.name}</h2>
						<span className={styles.metaLine}>
							{GROUP_STATUS_LABEL[group.status]} · {group.mentor.name} /{' '}
							{group.support.name}
						</span>
					</div>
					<p className={styles.metaLine}>
						Оплаты месяца: оплатили {buckets.paid.studentCount} (
						{formatMoney(buckets.paid.amountSum)}) · ожидается{' '}
						{buckets.awaiting.studentCount} (
						{formatMoney(buckets.awaiting.amountSum)}) · должны{' '}
						{buckets.overdue.studentCount} (
						{formatMoney(buckets.overdue.amountSum)})
					</p>
				</section>

				<section className={styles.panel}>
					<div className={styles.panelHead}>
						<h2 className={styles.panelTitle}>Студенты</h2>
						<span className={styles.metaLine}>
							Порог допуска {DEFAULT_ADMISSION_THRESHOLD}%
						</span>
					</div>

					{rows.length === 0 ? (
						<p className={styles.empty}>Нет студентов</p>
					) : (
						<div className={styles.tableFrame}>
							<table className={styles.table}>
								<thead>
									<tr>
										<th scope='col'>Студент</th>
										<th scope='col'>Посещаемость</th>
										<th scope='col'>ДЗ</th>
										<th scope='col'>Экзамены</th>
										<th scope='col'>Допуск</th>
										<th scope='col'>Риск</th>
									</tr>
								</thead>
								<tbody>
									{rows.map(row => {
										const admitted =
											row.attendancePercent >= DEFAULT_ADMISSION_THRESHOLD &&
											row.homeworkPercent >= DEFAULT_ADMISSION_THRESHOLD &&
											row.examPercent >= DEFAULT_ADMISSION_THRESHOLD

										return (
											<tr key={row.studentId}>
												<td>
													<Link
														href={`/director/students/${row.studentId}`}
														className={styles.nameLink}
													>
														{row.fullName}
													</Link>
												</td>
												<td>{row.attendancePercent}%</td>
												<td>{row.homeworkPercent}%</td>
												<td>{row.examPercent}%</td>
												<td>
													<span
														className={[
															styles.badge,
															admitted ? styles.badgeOk : styles.badgeMuted,
														].join(' ')}
													>
														{admitted ? 'Да' : 'Нет'}
													</span>
												</td>
												<td>
													<span
														className={[
															styles.badge,
															row.level === 'ok'
																? styles.badgeOk
																: row.level === 'critical'
																	? styles.badgeDanger
																	: styles.badgeWarn,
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
					)}
				</section>
			</>
		)
	}

	return (
		<section className={styles.page}>
			<header className={styles.header}>
				<div className={styles.headerMain}>
					<BackLink href='/director/reports'>К отчётам</BackLink>
					<h1 className={styles.title}>Отчёт по группе</h1>
				</div>
			</header>

			<div className={styles.toolbar}>
				<ReportEntitySelect
					label='Группа'
					paramName='groupId'
					basePath='/director/reports/group'
					options={groupOptions}
					value={group?.id ?? ''}
					placeholder='Группа'
				/>
			</div>

			{body}
		</section>
	)
}
