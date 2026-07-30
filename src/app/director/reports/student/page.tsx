/** Отчёт по студенту: список → табличный документ. */

import Link from 'next/link'
import { getGroupById, getGroups } from '@/entities/group'
import { calcStudentScores, getHomeworksByGroupId } from '@/entities/homework'
import {
	calcGroupCourseProgress,
	calcStudentAttendanceCounts,
	calcStudentAttendancePercent,
	getLessonsByGroupId,
} from '@/entities/lesson'
import {
	getPaymentByStudentId,
	resolveEffectivePaymentAmount,
	type PaymentStatus,
} from '@/entities/payment'
import { getStudentById, getStudents } from '@/entities/student'
import { BackLink } from '@/shared/ui/BackLink'
import styles from '../page.module.scss'
import { StudentPickerTable } from './StudentPickerTable'

const STATUS_LABEL = {
	active: 'Активен',
	completed: 'Завершил курс',
	expelled: 'Отчислен',
} as const

const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
	paid: 'Оплачено',
	due: 'К оплате',
	overdue: 'Просрочено',
}

const METHOD_LABEL = {
	cash: 'Наличные',
	online: 'Онлайн',
} as const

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

function formatDisplayDate(value: string): string {
	const date = new Date(`${value}T12:00:00`)
	if (Number.isNaN(date.getTime())) return value
	return date.toLocaleDateString('ru-RU', {
		day: 'numeric',
		month: 'short',
		year: 'numeric',
	})
}

function formatRuDate(value: string): string {
	const [year, month, day] = value.split('-')
	if (!year || !month || !day) return value
	return `${day}.${month}.${year}`
}

type PageProps = {
	searchParams: Promise<{ studentId?: string; groupId?: string }>
}

export default async function DirectorStudentReportPage({
	searchParams,
}: PageProps) {
	const { studentId = '', groupId = '' } = await searchParams
	const today = todayValue()

	const [students, groups] = await Promise.all([getStudents(), getGroups()])
	const groupById = new Map(groups.map(group => [group.id, group.name]))
	const groupOptions = [
		{ value: '', label: 'Все группы' },
		...groups
			.slice()
			.sort((a, b) => a.name.localeCompare(b.name, 'ru'))
			.map(group => ({ value: group.id, label: group.name })),
	]

	const filteredStudents = students
		.filter(student => (groupId ? student.groupId === groupId : true))
		.sort((a, b) => a.fullName.localeCompare(b.fullName, 'ru'))

	const listHref = groupId
		? `/director/reports/student?groupId=${encodeURIComponent(groupId)}`
		: '/director/reports/student'

	const student = studentId ? await getStudentById(studentId) : null

	if (!student) {
		return (
			<section className={styles.page}>
				<header className={styles.header}>
					<div className={styles.headerMain}>
						<BackLink href='/director/reports'>К отчётам</BackLink>
						<div className={styles.titleRow}>
							<h1 className={styles.title}>Отчёт по студенту</h1>
							<span className={styles.count}>{filteredStudents.length}</span>
						</div>
					</div>
				</header>

				<StudentPickerTable
					students={filteredStudents}
					groupById={groupById}
					groupFilterId={groupId}
					groupOptions={groupOptions}
				/>
			</section>
		)
	}

	const [group, lessons, homeworks, payment] = await Promise.all([
		getGroupById(student.groupId),
		getLessonsByGroupId(student.groupId),
		getHomeworksByGroupId(student.groupId),
		getPaymentByStudentId(student.id),
	])

	const attendancePercent = calcStudentAttendancePercent(student.id, lessons)
	const attendanceCounts = calcStudentAttendanceCounts(student.id, lessons)
	const scores = calcStudentScores(student.id, attendancePercent, homeworks)
	const courseProgress = group
		? calcGroupCourseProgress(group.plannedLessonsCount, lessons)
		: 0

	const historyNewest = payment
		? [...payment.history].sort((a, b) => b.paidAt.localeCompare(a.paidAt))
		: []

	return (
		<section className={styles.page}>
			<header className={styles.header}>
				<div className={styles.headerMain}>
					<BackLink href={listHref}>К студентам</BackLink>
				</div>
			</header>

			<article className={styles.reportDoc}>
				<header className={styles.reportHead}>
					<p className={styles.reportEyebrow}>Отчёт по студенту</p>
					<h1 className={styles.reportTitle}>{student.fullName}</h1>
					<p className={styles.reportMeta}>{formatRuDate(today)}</p>
				</header>

				<section className={styles.reportSection}>
					<div className={styles.reportSectionHead}>
						<h2 className={styles.reportSectionTitle}>Студент</h2>
						<Link
							href={`/director/students/${student.id}`}
							className={styles.backLink}
						>
							Профиль
						</Link>
					</div>
					<div className={styles.reportTableWrap}>
						<table className={styles.reportTable}>
							<tbody>
								<tr>
									<th scope='row'>Статус</th>
									<td>{STATUS_LABEL[student.status]}</td>
								</tr>
								<tr>
									<th scope='row'>Логин</th>
									<td>@{student.login}</td>
								</tr>
								<tr>
									<th scope='row'>Группа</th>
									<td>
										{group ? (
											<Link
												href={`/director/groups/${group.id}`}
												className={styles.nameLink}
											>
												{group.name}
											</Link>
										) : (
											student.groupId
										)}
									</td>
								</tr>
								<tr>
									<th scope='row'>Телефон</th>
									<td>{student.phone}</td>
								</tr>
								<tr>
									<th scope='row'>Gmail</th>
									<td>{student.gmail || '—'}</td>
								</tr>
								<tr>
									<th scope='row'>Поступление</th>
									<td>{formatDisplayDate(student.enrolledAt)}</td>
								</tr>
								<tr>
									<th scope='row'>Ментор / саппорт</th>
									<td>
										{group
											? `${group.mentor.name} / ${group.support.name}`
											: '—'}
									</td>
								</tr>
							</tbody>
						</table>
					</div>
				</section>

				<section className={styles.reportSection}>
					<div className={styles.reportSectionHead}>
						<h2 className={styles.reportSectionTitle}>Учёба</h2>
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
									<td>Посещаемость</td>
									<td>
										{attendanceCounts.total === 0
											? '—'
											: `${attendanceCounts.present}/${attendanceCounts.total}`}
									</td>
								</tr>
								<tr>
									<td>ДЗ</td>
									<td>
										{scores.homeworkCounts.max === 0
											? '—'
											: `${scores.homeworkCounts.earned}/${scores.homeworkCounts.max}`}
									</td>
								</tr>
								<tr>
									<td>Экзамены</td>
									<td>
										{scores.examCounts.max === 0
											? '—'
											: `${scores.examCounts.earned}/${scores.examCounts.max}`}
									</td>
								</tr>
								<tr>
									<td>Прогресс курса</td>
									<td>{courseProgress}%</td>
								</tr>
							</tbody>
						</table>
					</div>
				</section>

				<section className={styles.reportSection}>
					<div className={styles.reportSectionHead}>
						<h2 className={styles.reportSectionTitle}>Оплата</h2>
					</div>
					{!payment ? (
						<p className={styles.empty}>Нет платёжного профиля</p>
					) : (
						<div className={styles.reportTableWrap}>
							<table className={styles.reportTable}>
								<tbody>
									<tr>
										<th scope='row'>Статус</th>
										<td>
											<span
												className={[
													styles.badge,
													payment.status === 'paid'
														? styles.badgeOk
														: payment.status === 'overdue'
															? styles.badgeDanger
															: styles.badgeWarn,
												].join(' ')}
											>
												{PAYMENT_STATUS_LABEL[payment.status]}
											</span>
										</td>
									</tr>
									<tr>
										<th scope='row'>Сумма</th>
										<td>
											{formatMoney(
												resolveEffectivePaymentAmount(
													payment,
													group?.price ?? null,
													payment.nextPlannedDate,
												).amount,
											)}
										</td>
									</tr>
									<tr>
										<th scope='row'>День оплаты</th>
										<td>{payment.paymentDay}-е</td>
									</tr>
									<tr>
										<th scope='row'>Ближайшая дата</th>
										<td>{formatDisplayDate(payment.nextPlannedDate)}</td>
									</tr>
								</tbody>
							</table>
						</div>
					)}
				</section>

				{payment && historyNewest.length > 0 ? (
					<section className={styles.reportSection}>
						<div className={styles.reportSectionHead}>
							<h2 className={styles.reportSectionTitle}>История оплат</h2>
							<span className={styles.metaLine}>{historyNewest.length}</span>
						</div>
						<div className={styles.reportTableWrap}>
							<table className={styles.reportTable}>
								<thead>
									<tr>
										<th scope='col'>№</th>
										<th scope='col'>Дата</th>
										<th scope='col'>Сумма</th>
										<th scope='col'>Способ</th>
										<th scope='col'>Чек</th>
									</tr>
								</thead>
								<tbody>
									{historyNewest.map((record, index) => (
										<tr key={record.id}>
											<td className={styles.tableIndex}>{index + 1}</td>
											<td>{formatDisplayDate(record.paidAt)}</td>
											<td>{formatMoney(record.amount)}</td>
											<td>{METHOD_LABEL[record.method]}</td>
											<td>
												{record.receiptUrl ? (
													<a
														href={record.receiptUrl}
														target='_blank'
														rel='noreferrer'
														className={styles.nameLink}
													>
														Открыть
													</a>
												) : (
													'—'
												)}
											</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>
					</section>
				) : null}
			</article>
		</section>
	)
}
