/** Отчёт по студенту: учёба, допуск, оплаты. */

import Link from 'next/link'
import { getGroupById } from '@/entities/group'
import {
	calcAdmissionIndicators,
	calcStudentStudyRisk,
	DEFAULT_ADMISSION_THRESHOLD,
	getHomeworksByGroupId,
} from '@/entities/homework'
import {
	calcGroupCourseProgress,
	calcStudentAttendancePercent,
	getLessonsByGroupId,
} from '@/entities/lesson'
import {
	getPaymentByStudentId,
	type PaymentStatus,
} from '@/entities/payment'
import { getStudentById, getStudents } from '@/entities/student'
import { BackLink } from '@/shared/ui/BackLink'
import { ReportEntitySelect } from '../ReportEntitySelect'
import styles from '../page.module.scss'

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

const RISK_LABEL = {
	ok: 'Норма',
	struggling: 'Хромает',
	critical: 'Плохо',
} as const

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

type PageProps = {
	searchParams: Promise<{ studentId?: string }>
}

export default async function DirectorStudentReportPage({
	searchParams,
}: PageProps) {
	const { studentId = '' } = await searchParams
	const students = await getStudents()
	const studentOptions = students
		.slice()
		.sort((a, b) => a.fullName.localeCompare(b.fullName, 'ru'))
		.map(student => ({ value: student.id, label: student.fullName }))

	const student = studentId ? await getStudentById(studentId) : null

	let body = <p className={styles.empty}>Выберите студента</p>

	if (student) {
		const [group, lessons, homeworks, payment] = await Promise.all([
			getGroupById(student.groupId),
			getLessonsByGroupId(student.groupId),
			getHomeworksByGroupId(student.groupId),
			getPaymentByStudentId(student.id),
		])

		const attendancePercent = calcStudentAttendancePercent(
			student.id,
			lessons,
		)
		const admission = calcAdmissionIndicators(
			student.id,
			attendancePercent,
			homeworks,
			DEFAULT_ADMISSION_THRESHOLD,
		)
		const risk = calcStudentStudyRisk(admission)
		const courseProgress = group
			? calcGroupCourseProgress(group.plannedLessonsCount, lessons)
			: 0

		const historyNewest = payment
			? [...payment.history].sort((a, b) => b.paidAt.localeCompare(a.paidAt))
			: []

		body = (
			<>
				<div className={styles.summaryGrid}>
					<div className={styles.summaryCard}>
						<span className={styles.summaryLabel}>Посещаемость</span>
						<span className={styles.summaryValue}>
							{admission.attendancePercent}%
						</span>
					</div>
					<div className={styles.summaryCard}>
						<span className={styles.summaryLabel}>ДЗ</span>
						<span className={styles.summaryValue}>
							{admission.homeworkPercent}%
						</span>
					</div>
					<div className={styles.summaryCard}>
						<span className={styles.summaryLabel}>Экзамены</span>
						<span className={styles.summaryValue}>
							{admission.examPercent}%
						</span>
					</div>
					<div className={styles.summaryCard}>
						<span className={styles.summaryLabel}>Допуск</span>
						<span className={styles.summaryValue}>
							{admission.admitted ? 'Да' : 'Нет'}
						</span>
					</div>
					<div className={styles.summaryCard}>
						<span className={styles.summaryLabel}>Риск</span>
						<span className={styles.summaryValue}>{RISK_LABEL[risk]}</span>
					</div>
					<div className={styles.summaryCard}>
						<span className={styles.summaryLabel}>Прогресс курса</span>
						<span className={styles.summaryValue}>{courseProgress}%</span>
					</div>
				</div>

				<section className={styles.panel}>
					<div className={styles.panelHead}>
						<h2 className={styles.panelTitle}>{student.fullName}</h2>
						<Link
							href={`/director/students/${student.id}`}
							className={styles.backLink}
						>
							Профиль
						</Link>
					</div>
					<div className={styles.factsGrid}>
						<div className={styles.fact}>
							<span className={styles.factLabel}>Статус</span>
							<span className={styles.factValue}>
								{STATUS_LABEL[student.status]}
							</span>
						</div>
						<div className={styles.fact}>
							<span className={styles.factLabel}>Группа</span>
							<span className={styles.factValue}>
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
							</span>
						</div>
						<div className={styles.fact}>
							<span className={styles.factLabel}>Телефон</span>
							<span className={styles.factValue}>{student.phone}</span>
						</div>
						<div className={styles.fact}>
							<span className={styles.factLabel}>Поступление</span>
							<span className={styles.factValue}>
								{formatDisplayDate(student.enrolledAt)}
							</span>
						</div>
						<div className={styles.fact}>
							<span className={styles.factLabel}>Порог допуска</span>
							<span className={styles.factValue}>
								{DEFAULT_ADMISSION_THRESHOLD}%
							</span>
						</div>
						<div className={styles.fact}>
							<span className={styles.factLabel}>Ментор / саппорт</span>
							<span className={styles.factValue}>
								{group
									? `${group.mentor.name} / ${group.support.name}`
									: '—'}
							</span>
						</div>
					</div>
				</section>

				<section className={styles.panel}>
					<h2 className={styles.panelTitle}>Оплата</h2>
					{!payment ? (
						<p className={styles.empty}>Нет платёжного профиля</p>
					) : (
						<>
							<div className={styles.factsGrid}>
								<div className={styles.fact}>
									<span className={styles.factLabel}>Статус</span>
									<span className={styles.factValue}>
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
									</span>
								</div>
								<div className={styles.fact}>
									<span className={styles.factLabel}>Сумма</span>
									<span className={styles.factValue}>
										{formatMoney(payment.amount)}
									</span>
								</div>
								<div className={styles.fact}>
									<span className={styles.factLabel}>День оплаты</span>
									<span className={styles.factValue}>
										{payment.paymentDay}-е
									</span>
								</div>
								<div className={styles.fact}>
									<span className={styles.factLabel}>Ближайшая дата</span>
									<span className={styles.factValue}>
										{formatDisplayDate(payment.nextPlannedDate)}
									</span>
								</div>
							</div>

							{historyNewest.length > 0 ? (
								<div className={[styles.tableFrame, styles.tableSpacer].join(' ')}>
									<table className={styles.table}>
										<thead>
											<tr>
												<th scope='col'>Дата</th>
												<th scope='col'>Сумма</th>
												<th scope='col'>Способ</th>
											</tr>
										</thead>
										<tbody>
											{historyNewest.slice(0, 8).map(record => (
												<tr key={record.id}>
													<td>{formatDisplayDate(record.paidAt)}</td>
													<td>{formatMoney(record.amount)}</td>
													<td>
														{record.method === 'cash' ? 'Наличные' : 'Онлайн'}
													</td>
												</tr>
											))}
										</tbody>
									</table>
								</div>
							) : (
								<p className={styles.empty}>Нет записей в истории</p>
							)}
						</>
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
					<h1 className={styles.title}>Отчёт по студенту</h1>
				</div>
			</header>

			<div className={styles.toolbar}>
				<ReportEntitySelect
					label='Студент'
					paramName='studentId'
					basePath='/director/reports/student'
					options={studentOptions}
					value={student?.id ?? ''}
					placeholder='Студент'
				/>
			</div>

			{body}
		</section>
	)
}
