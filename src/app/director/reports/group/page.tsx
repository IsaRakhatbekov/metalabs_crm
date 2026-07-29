/** Отчёт по группе: список групп → табличный документ. */

import Link from 'next/link'
import {
	buildGroupStudentRows,
	calcGroupStats,
	formatGroupDisplayDate,
	formatGroupScheduleDays,
	getGroupById,
	getGroups,
	GroupCard,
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
import {
	calcMonthPaymentBuckets,
	getPayments,
	type MonthPaymentKind,
} from '@/entities/payment'
import { getStudents } from '@/entities/student'
import { BackLink } from '@/shared/ui/BackLink'
import styles from '../page.module.scss'

const PAYMENT_KIND_LABEL: Record<MonthPaymentKind, string> = {
	paid: 'Оплатил',
	awaiting: 'Ожидается',
	overdue: 'Должен',
}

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

function formatRuDate(value: string): string {
	const [year, month, day] = value.split('-')
	if (!year || !month || !day) return value
	return `${day}.${month}.${year}`
}

type PageProps = {
	searchParams: Promise<{ groupId?: string }>
}

export default async function DirectorGroupReportPage({
	searchParams,
}: PageProps) {
	const { groupId = '' } = await searchParams
	const today = todayValue()
	const groups = await getGroups()
	const sortedGroups = groups
		.slice()
		.sort((a, b) => a.name.localeCompare(b.name, 'ru'))

	const group = groupId ? await getGroupById(groupId) : null

	if (!group) {
		return (
			<section className={styles.page}>
				<header className={styles.header}>
					<div className={styles.headerMain}>
						<BackLink href='/director/reports'>К отчётам</BackLink>
						<div className={styles.titleRow}>
							<h1 className={styles.title}>Отчёт по группе</h1>
							<span className={styles.count}>{sortedGroups.length}</span>
						</div>
					</div>
				</header>

				{sortedGroups.length === 0 ? (
					<p className={styles.empty}>Нет групп</p>
				) : (
					<div className={styles.pickList}>
						{sortedGroups.map(item => (
							<Link
								key={item.id}
								href={`/director/reports/group?groupId=${item.id}`}
								className={styles.pickCardLink}
							>
								<GroupCard group={item} />
							</Link>
						))}
					</div>
				)}
			</section>
		)
	}

	const [allStudents, lessons, homeworks, payments] = await Promise.all([
		getStudents(),
		getLessonsByGroupId(group.id),
		getHomeworksByGroupId(group.id),
		getPayments(),
	])

	const students = allStudents.filter(student => student.groupId === group.id)
	const studentsById = new Map(students.map(student => [student.id, student]))
	const studentIds = new Set(students.map(student => student.id))
	const stats = calcGroupStats(students, lessons, homeworks)
	const progress = calcGroupCourseProgress(group.plannedLessonsCount, lessons)
	const rows = buildGroupStudentRows(students, lessons, homeworks, {
		payments: payments.filter(payment => studentIds.has(payment.studentId)),
		groupPrice: group.price,
	})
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

	const paymentRows = buckets.rows
		.slice()
		.sort((a, b) => {
			const order = { overdue: 0, awaiting: 1, paid: 2 } as const
			return (
				order[a.kind] - order[b.kind] ||
				(studentsById.get(a.studentId)?.fullName ?? '').localeCompare(
					studentsById.get(b.studentId)?.fullName ?? '',
					'ru',
				)
			)
		})

	const conductedLessons = lessons.filter(lesson => lesson.date <= today).length
	const scheduleLabel = `${formatGroupScheduleDays(group.schedule.days)} · ${group.schedule.time}`

	return (
		<section className={styles.page}>
			<header className={styles.header}>
				<div className={styles.headerMain}>
					<BackLink href='/director/reports/group'>К группам</BackLink>
				</div>
			</header>

			<article className={styles.reportDoc}>
				<header className={styles.reportHead}>
					<p className={styles.reportEyebrow}>Отчёт по группе</p>
					<h1 className={styles.reportTitle}>{group.name}</h1>
					<p className={styles.reportMeta}>
						{formatRuDate(today)} · порог допуска {DEFAULT_ADMISSION_THRESHOLD}%
					</p>
				</header>

				<section className={styles.reportSection}>
					<div className={styles.reportSectionHead}>
						<h2 className={styles.reportSectionTitle}>Группа</h2>
					</div>
					<div className={styles.reportTableWrap}>
						<table className={styles.reportTable}>
							<tbody>
								<tr>
									<th scope='row'>Статус</th>
									<td>{GROUP_STATUS_LABEL[group.status]}</td>
								</tr>
								<tr>
									<th scope='row'>Код</th>
									<td>{group.code}</td>
								</tr>
								<tr>
									<th scope='row'>Период</th>
									<td>
										{formatGroupDisplayDate(group.dates.start)} —{' '}
										{formatGroupDisplayDate(group.dates.end)}
									</td>
								</tr>
								<tr>
									<th scope='row'>Расписание</th>
									<td>{scheduleLabel}</td>
								</tr>
								<tr>
									<th scope='row'>Ментор</th>
									<td>{group.mentor.name}</td>
								</tr>
								<tr>
									<th scope='row'>Саппорт</th>
									<td>{group.support.name}</td>
								</tr>
								<tr>
									<th scope='row'>Уроки</th>
									<td>
										{conductedLessons} / {group.plannedLessonsCount}
									</td>
								</tr>
							</tbody>
						</table>
					</div>
				</section>

				<section className={styles.reportSection}>
					<div className={styles.reportSectionHead}>
						<h2 className={styles.reportSectionTitle}>Сводка</h2>
						<div className={styles.reportSectionMeta}>
							<span className={[styles.badge, styles.badgeOk].join(' ')}>
								Допуск {admittedCount}
							</span>
							<span className={[styles.badge, styles.badgeWarn].join(' ')}>
								Риск {riskCount}
							</span>
							<span className={[styles.badge, styles.badgeDanger].join(' ')}>
								Долг {buckets.overdue.studentCount}
							</span>
						</div>
					</div>
					<div className={styles.reportTableWrap}>
						<table className={styles.reportTable}>
							<thead>
								<tr>
									<th scope='col'>Показатель</th>
									<th scope='col'>Значение</th>
								</tr>
							</thead>
							<tbody>
								<tr>
									<td>Студенты</td>
									<td>{students.length}</td>
								</tr>
								<tr>
									<td>Прогресс курса</td>
									<td>{progress}%</td>
								</tr>
								<tr>
									<td>Средняя посещаемость</td>
									<td>{stats.attendancePercent}%</td>
								</tr>
								<tr>
									<td>Средний % ДЗ</td>
									<td>{stats.homeworkPercent}%</td>
								</tr>
								<tr>
									<td>Средний % экзаменов</td>
									<td>{stats.examPercent}%</td>
								</tr>
								<tr>
									<td>На допуске</td>
									<td>
										{admittedCount} из {students.length}
									</td>
								</tr>
								<tr>
									<td>В риске</td>
									<td>{riskCount}</td>
								</tr>
								<tr>
									<td>Оплатили (мес.)</td>
									<td>
										{buckets.paid.studentCount} ·{' '}
										{formatMoney(buckets.paid.amountSum)}
									</td>
								</tr>
								<tr>
									<td>Ожидается (мес.)</td>
									<td>
										{buckets.awaiting.studentCount} ·{' '}
										{formatMoney(buckets.awaiting.amountSum)}
									</td>
								</tr>
								<tr>
									<td>Должники (мес.)</td>
									<td>
										{buckets.overdue.studentCount} ·{' '}
										{formatMoney(buckets.overdue.amountSum)}
									</td>
								</tr>
							</tbody>
						</table>
					</div>
				</section>

				<section className={styles.reportSection}>
					<div className={styles.reportSectionHead}>
						<h2 className={styles.reportSectionTitle}>Студенты</h2>
						<span className={styles.metaLine}>{rows.length}</span>
					</div>
					{rows.length === 0 ? (
						<p className={styles.empty}>Нет студентов</p>
					) : (
						<div className={styles.reportTableWrap}>
							<table className={styles.reportTable}>
								<thead>
									<tr>
										<th scope='col'>№</th>
										<th scope='col'>Студент</th>
										<th scope='col'>Посещаемость</th>
										<th scope='col'>ДЗ</th>
										<th scope='col'>Экзамены</th>
										<th scope='col'>Допуск</th>
										<th scope='col'>Риск</th>
									</tr>
								</thead>
								<tbody>
									{rows.map((row, index) => {
										const admitted =
											row.attendancePercent >= DEFAULT_ADMISSION_THRESHOLD &&
											row.homeworkPercent >= DEFAULT_ADMISSION_THRESHOLD &&
											row.examPercent >= DEFAULT_ADMISSION_THRESHOLD

										return (
											<tr key={row.studentId}>
												<td className={styles.tableIndex}>{index + 1}</td>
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

				<section className={styles.reportSection}>
					<div className={styles.reportSectionHead}>
						<h2 className={styles.reportSectionTitle}>Оплаты за месяц</h2>
						<span className={styles.metaLine}>{paymentRows.length}</span>
					</div>
					{paymentRows.length === 0 ? (
						<p className={styles.empty}>Нет записей</p>
					) : (
						<div className={styles.reportTableWrap}>
							<table className={styles.reportTable}>
								<thead>
									<tr>
										<th scope='col'>№</th>
										<th scope='col'>Студент</th>
										<th scope='col'>Статус</th>
										<th scope='col'>Сумма</th>
										<th scope='col'>Дата</th>
									</tr>
								</thead>
								<tbody>
									{paymentRows.map((row, index) => (
										<tr key={row.paymentId}>
											<td className={styles.tableIndex}>{index + 1}</td>
											<td>
												<Link
													href={`/director/students/${row.studentId}`}
													className={styles.nameLink}
												>
													{studentsById.get(row.studentId)?.fullName ??
														row.studentId}
												</Link>
											</td>
											<td>
												<span
													className={[
														styles.badge,
														row.kind === 'paid'
															? styles.badgeOk
															: row.kind === 'overdue'
																? styles.badgeDanger
																: styles.badgeWarn,
													].join(' ')}
												>
													{PAYMENT_KIND_LABEL[row.kind]}
												</span>
											</td>
											<td>{formatMoney(row.amount)}</td>
											<td>{formatRuDate(row.date)}</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>
					)}
				</section>
			</article>
		</section>
	)
}
