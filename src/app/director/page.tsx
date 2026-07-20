/**
 * Обзор директора: сводка по школе из существующих сущностей.
 * Без выдуманных полей и агрегатов.
 */

import {
	getEmployees,
	type EmployeeFull,
} from '@/entities/employee'
import { getGroups, type GroupFull, type GroupStatus } from '@/entities/group'
import {
	calcAdmissionIndicators,
	DEFAULT_ADMISSION_THRESHOLD,
	getHomeworks,
	type HomeworkFull,
} from '@/entities/homework'
import {
	calcStudentAttendancePercent,
	getLessons,
	type LessonFull,
} from '@/entities/lesson'
import {
	getPayments,
	type PaymentStatus,
} from '@/entities/payment'
import { getPortfolios, type PortfolioFull } from '@/entities/portfolio'
import { getStudents, type StudentFull, type StudentStatus } from '@/entities/student'
import { DirectorPaymentsCharts } from './DirectorPaymentsCharts'
import { DirectorSchoolCharts } from './DirectorSchoolCharts'
import styles from './page.module.scss'

/** ДЗ на проверке дольше этого числа дней попадает в блок контроля. */
const REVIEW_ALERT_DAYS = 2

const GROUP_STATUS_LABEL: Record<GroupStatus, string> = {
	planned: 'Запланированы',
	active: 'Активные',
	completed: 'Завершены',
	archived: 'Архив',
}

const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
	paid: 'Оплачено',
	due: 'К оплате',
	overdue: 'Просрочено',
}

const STUDENT_STATUS_LABEL: Record<StudentStatus, string> = {
	active: 'Активные',
	completed: 'Завершили',
	expelled: 'Отчислены',
}

type AdmissionRow = {
	studentId: string
	studentName: string
	groupName: string
	attendancePercent: number
	homeworkPercent: number
	examPercent: number
	admitted: boolean
}

type ReviewRow = {
	studentId: string
	studentName: string
	groupId: string
	groupName: string
	supportName: string
	homeworkTitle: string
	waitingDays: number
}

type PortfolioGroupRow = {
	groupId: string
	groupName: string
	count: number
}

function todayValue(): string {
	const now = new Date()
	const y = now.getFullYear()
	const m = String(now.getMonth() + 1).padStart(2, '0')
	const d = String(now.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

function monthPrefix(date: string): string {
	return date.slice(0, 7)
}

function formatMoney(amount: number): string {
	return `${amount.toLocaleString('ru-RU')} сом`
}

function formatRuDate(value: string): string {
	const [year, month, day] = value.split('-')
	if (!year || !month || !day) return value
	return `${day}.${month}.${year}`
}

function daysBetween(from: string, to: string): number {
	const start = new Date(`${from.slice(0, 10)}T12:00:00`)
	const end = new Date(`${to.slice(0, 10)}T12:00:00`)
	if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0
	return Math.max(
		0,
		Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)),
	)
}

function buildMonthGrid(anchor: string) {
	const [yearStr, monthStr] = anchor.split('-')
	const year = Number(yearStr)
	const month = Number(monthStr)
	const first = new Date(year, month - 1, 1)
	const daysInMonth = new Date(year, month, 0).getDate()
	const startWeekday = (first.getDay() + 6) % 7
	const cells: Array<{ date: string | null; day: number | null }> = []

	for (let i = 0; i < startWeekday; i += 1) {
		cells.push({ date: null, day: null })
	}

	for (let day = 1; day <= daysInMonth; day += 1) {
		const date = `${yearStr}-${monthStr}-${String(day).padStart(2, '0')}`
		cells.push({ date, day })
	}

	while (cells.length % 7 !== 0) {
		cells.push({ date: null, day: null })
	}

	return {
		label: first.toLocaleDateString('ru-RU', {
			month: 'long',
			year: 'numeric',
		}),
		cells,
	}
}

function countByStatus<T extends string>(
	items: Array<{ status: T }>,
): Record<T, number> {
	const result = {} as Record<T, number>
	for (const item of items) {
		result[item.status] = (result[item.status] ?? 0) + 1
	}
	return result
}

function buildAdmissionRows(
	students: StudentFull[],
	groupsById: Map<string, GroupFull>,
	lessonsByGroup: Map<string, LessonFull[]>,
	homeworksByGroup: Map<string, HomeworkFull[]>,
): AdmissionRow[] {
	const rows: AdmissionRow[] = []

	for (const student of students) {
		if (student.status !== 'active') continue

		const group = groupsById.get(student.groupId)
		const lessons = lessonsByGroup.get(student.groupId) ?? []
		const homeworks = homeworksByGroup.get(student.groupId) ?? []
		const attendancePercent = calcStudentAttendancePercent(student.id, lessons)
		const admission = calcAdmissionIndicators(
			student.id,
			attendancePercent,
			homeworks,
			DEFAULT_ADMISSION_THRESHOLD,
		)

		rows.push({
			studentId: student.id,
			studentName: student.fullName,
			groupName: group?.name ?? student.groupId,
			attendancePercent: admission.attendancePercent,
			homeworkPercent: admission.homeworkPercent,
			examPercent: admission.examPercent,
			admitted: admission.admitted,
		})
	}

	return rows.sort((a, b) => {
		if (a.admitted !== b.admitted) return a.admitted ? 1 : -1
		const minA = Math.min(a.attendancePercent, a.homeworkPercent, a.examPercent)
		const minB = Math.min(b.attendancePercent, b.homeworkPercent, b.examPercent)
		return minA - minB
	})
}

function buildReviewRows(
	homeworks: HomeworkFull[],
	studentsById: Map<string, StudentFull>,
	groupsById: Map<string, GroupFull>,
	today: string,
): ReviewRow[] {
	const rows: ReviewRow[] = []

	for (const homework of homeworks) {
		const group = groupsById.get(homework.groupId)

		for (const submission of homework.submissions) {
			if (submission.status !== 'on_review' || !submission.submittedAt) continue

			const student = studentsById.get(submission.studentId)
			const waitingDays = daysBetween(submission.submittedAt, today)

			rows.push({
				studentId: submission.studentId,
				studentName: student?.fullName ?? submission.studentId,
				groupId: homework.groupId,
				groupName: group?.name ?? homework.groupId,
				supportName: group?.support.name ?? '',
				homeworkTitle: homework.title,
				waitingDays,
			})
		}
	}

	return rows.sort((a, b) => b.waitingDays - a.waitingDays)
}

function buildEmployeeLoads(
	employees: EmployeeFull[],
	groups: GroupFull[],
): Array<{ id: string; label: string; value: number }> {
	return employees
		.filter(employee => employee.status === 'active')
		.map(employee => {
			const count = groups.filter(group => {
				if (employee.role === 'mentor') return group.mentor.id === employee.id
				return group.support.id === employee.id
			}).length

			return {
				id: employee.id,
				label: employee.fullName,
				value: count,
			}
		})
		.sort((a, b) => b.value - a.value || a.label.localeCompare(b.label, 'ru'))
}

function buildPortfolioByGroup(
	groups: GroupFull[],
	portfolios: PortfolioFull[],
): PortfolioGroupRow[] {
	return groups
		.filter(group => group.status === 'active' || group.status === 'planned')
		.map(group => ({
			groupId: group.id,
			groupName: group.name,
			count: portfolios.filter(item => item.groupId === group.id).length,
		}))
		.sort((a, b) => a.count - b.count || a.groupName.localeCompare(b.groupName, 'ru'))
}

export default async function DirectorPage() {
	const today = todayValue()
	const currentMonth = monthPrefix(today)

	const [groups, students, employees, lessons, homeworks, payments, portfolios] =
		await Promise.all([
			getGroups(),
			getStudents(),
			getEmployees(),
			getLessons(),
			getHomeworks(),
			getPayments(),
			getPortfolios(),
		])

	const groupsById = new Map(groups.map(group => [group.id, group]))
	const studentsById = new Map(students.map(student => [student.id, student]))

	const lessonsByGroup = new Map<string, LessonFull[]>()
	for (const lesson of lessons) {
		const list = lessonsByGroup.get(lesson.groupId) ?? []
		list.push(lesson)
		lessonsByGroup.set(lesson.groupId, list)
	}

	const homeworksByGroup = new Map<string, HomeworkFull[]>()
	for (const homework of homeworks) {
		const list = homeworksByGroup.get(homework.groupId) ?? []
		list.push(homework)
		homeworksByGroup.set(homework.groupId, list)
	}

	const groupStatusCounts = countByStatus(groups)
	const studentStatusCounts = countByStatus(students) as Partial<
		Record<StudentStatus, number>
	>
	const activeStudents = students.filter(student => student.status === 'active')

	const admissionRows = buildAdmissionRows(
		students,
		groupsById,
		lessonsByGroup,
		homeworksByGroup,
	)
	const admittedCount = admissionRows.filter(row => row.admitted).length
	const notAdmittedRows = admissionRows.filter(row => !row.admitted)

	const attendanceOk = admissionRows.filter(
		row => row.attendancePercent >= DEFAULT_ADMISSION_THRESHOLD,
	).length
	const homeworkOk = admissionRows.filter(
		row => row.homeworkPercent >= DEFAULT_ADMISSION_THRESHOLD,
	).length
	const examOk = admissionRows.filter(
		row => row.examPercent >= DEFAULT_ADMISSION_THRESHOLD,
	).length

	const reviewRows = buildReviewRows(homeworks, studentsById, groupsById, today)
	const longReviewRows = reviewRows.filter(
		row => row.waitingDays >= REVIEW_ALERT_DAYS,
	)

	const employeeLoads = buildEmployeeLoads(employees, groups)

	const paymentsDueThisMonth = payments
		.filter(
			payment =>
				payment.status === 'due' &&
				monthPrefix(payment.nextPlannedDate) === currentMonth,
		)
		.sort((a, b) => a.nextPlannedDate.localeCompare(b.nextPlannedDate))

	const paymentsOverdue = payments
		.filter(payment => payment.status === 'overdue')
		.sort((a, b) => a.nextPlannedDate.localeCompare(b.nextPlannedDate))

	const paidThisMonthRecords = payments.flatMap(payment =>
		payment.history
			.filter(record => monthPrefix(record.paidAt) === currentMonth)
			.map(record => ({ payment, record })),
	)
	const paidStudentsThisMonth = new Set(
		paidThisMonthRecords.map(item => item.payment.studentId),
	)
	const incomeFact = paidThisMonthRecords.reduce(
		(sum, item) => sum + item.record.amount,
		0,
	)
	const incomePlan = payments.reduce((sum, payment) => sum + payment.amount, 0)
	const overdueSum = paymentsOverdue.reduce(
		(sum, payment) => sum + payment.amount,
		0,
	)
	const dueSum = paymentsDueThisMonth.reduce(
		(sum, payment) => sum + payment.amount,
		0,
	)

	const month = buildMonthGrid(today)
	const paymentByDate = new Map<string, PaymentStatus[]>()
	for (const payment of payments) {
		const date = payment.nextPlannedDate
		if (monthPrefix(date) !== currentMonth) continue
		const list = paymentByDate.get(date) ?? []
		list.push(payment.status)
		paymentByDate.set(date, list)
	}

	/** Последние 6 месяцев поступлений из history. */
	const monthlyIncomeMap = new Map<string, number>()
	const [yearStr, monthStr] = currentMonth.split('-')
	const anchorYear = Number(yearStr)
	const anchorMonth = Number(monthStr)
	for (let offset = 5; offset >= 0; offset -= 1) {
		const date = new Date(anchorYear, anchorMonth - 1 - offset, 1)
		const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
		monthlyIncomeMap.set(key, 0)
	}
	for (const payment of payments) {
		for (const record of payment.history) {
			const key = monthPrefix(record.paidAt)
			if (!monthlyIncomeMap.has(key)) continue
			monthlyIncomeMap.set(key, (monthlyIncomeMap.get(key) ?? 0) + record.amount)
		}
	}
	const monthlyIncome = [...monthlyIncomeMap.entries()].map(([key, amount]) => {
		const [y, m] = key.split('-')
		const labelDate = new Date(Number(y), Number(m) - 1, 1)
		return {
			key,
			label: labelDate.toLocaleDateString('ru-RU', { month: 'short' }).replace('.', ''),
			amount,
		}
	})

	const portfolioByGroup = buildPortfolioByGroup(groups, portfolios)

	function studentName(studentId: string): string {
		return studentsById.get(studentId)?.fullName ?? studentId
	}

	const monthTitle = `${currentMonth.slice(5)}.${currentMonth.slice(0, 4)}`
	const activeBase = Math.max(1, activeStudents.length)

	const groupStatusOrder: GroupStatus[] = [
		'active',
		'planned',
		'completed',
		'archived',
	]

	const admissionFunnel = [
		{
			key: 'active',
			label: 'Активные',
			value: activeStudents.length,
			pct: 100,
		},
		{
			key: 'attendance',
			label: 'Посещаемость ок',
			value: attendanceOk,
			pct: Math.round((attendanceOk / activeBase) * 100),
		},
		{
			key: 'homework',
			label: 'ДЗ ок',
			value: homeworkOk,
			pct: Math.round((homeworkOk / activeBase) * 100),
		},
		{
			key: 'exam',
			label: 'Экзамен ок',
			value: examOk,
			pct: Math.round((examOk / activeBase) * 100),
		},
		{
			key: 'admitted',
			label: 'Допущены',
			value: admittedCount,
			pct: Math.round((admittedCount / activeBase) * 100),
		},
	]

	return (
		<div className={styles.page}>
			<header className={styles.header}>
				<h1 className={styles.pageTitle}>Обзор</h1>
				<p className={styles.pageDate}>{formatRuDate(today)}</p>
			</header>

			<DirectorPaymentsCharts
				incomePlan={incomePlan}
				incomeFact={incomeFact}
				overdueSum={overdueSum}
				dueSum={dueSum}
				overdueCount={paymentsOverdue.length}
				dueCount={paymentsDueThisMonth.length}
				statusPaidCount={payments.filter(p => p.status === 'paid').length}
				statusDueCount={payments.filter(p => p.status === 'due').length}
				statusOverdueCount={payments.filter(p => p.status === 'overdue').length}
				paidStudentsCount={paidStudentsThisMonth.size}
				profilesCount={payments.length}
				monthLabel={monthTitle}
				monthlyIncome={monthlyIncome}
				dueItems={paymentsDueThisMonth.map(payment => ({
					id: payment.id,
					studentName: studentName(payment.studentId),
					dateLabel: formatRuDate(payment.nextPlannedDate),
					amountLabel: formatMoney(payment.amount),
					status: 'due' as const,
					statusLabel: PAYMENT_STATUS_LABEL.due,
				}))}
				overdueItems={paymentsOverdue.map(payment => ({
					id: payment.id,
					studentName: studentName(payment.studentId),
					dateLabel: formatRuDate(payment.nextPlannedDate),
					amountLabel: formatMoney(payment.amount),
					status: 'overdue' as const,
					statusLabel: PAYMENT_STATUS_LABEL.overdue,
				}))}
			/>

			<DirectorSchoolCharts
				groupStatus={groupStatusOrder.map(status => ({
					key: status,
					label: GROUP_STATUS_LABEL[status],
					value: groupStatusCounts[status] ?? 0,
				}))}
				studentStatus={(
					['active', 'completed', 'expelled'] as StudentStatus[]
				).map(status => ({
					key: status,
					label: STUDENT_STATUS_LABEL[status],
					value: studentStatusCounts[status] ?? 0,
				}))}
				admissionFunnel={admissionFunnel}
				admissionKpis={[
					{
						label: 'Допущены',
						value: String(admittedCount),
						deltaLabel: `${Math.round((admittedCount / activeBase) * 100)}%`,
						deltaTone: admittedCount > 0 ? 'up' : 'neutral',
					},
					{
						label: 'Ниже порога',
						value: String(notAdmittedRows.length),
						deltaLabel: `${Math.round((notAdmittedRows.length / activeBase) * 100)}%`,
						deltaTone: notAdmittedRows.length > 0 ? 'down' : 'neutral',
					},
					{
						label: `ДЗ ≥ ${REVIEW_ALERT_DAYS} дн`,
						value: String(longReviewRows.length),
						deltaTone: longReviewRows.length > 0 ? 'down' : 'neutral',
					},
				]}
				portfolioByGroup={portfolioByGroup.map(row => ({
					key: row.groupId,
					label: row.groupName,
					value: row.count,
				}))}
				employeeLoad={employeeLoads.map(row => ({
					key: row.id,
					label: row.label,
					value: row.value,
				}))}
				belowThreshold={notAdmittedRows.slice(0, 8).map(row => ({
					id: row.studentId,
					name: row.studentName,
					meta: row.groupName,
					valueLabel: `пос. ${row.attendancePercent}% · ДЗ ${row.homeworkPercent}% · экз. ${row.examPercent}%`,
				}))}
				longReview={longReviewRows.slice(0, 8).map(row => ({
					id: `${row.studentId}-${row.homeworkTitle}`,
					name: row.studentName,
					meta: `${row.groupName} · ${row.homeworkTitle}`,
					valueLabel: `${row.waitingDays} дн · ${row.supportName}`,
				}))}
				threshold={DEFAULT_ADMISSION_THRESHOLD}
			/>

			<section className={`${styles.panel} ${styles.calendarSection}`}>
				<div className={styles.calendarHead}>
					<div>
						<h2 className={styles.panelTitle}>Календарь оплат</h2>
						<p className={styles.panelMeta}>{month.label}</p>
					</div>
				</div>
				<div className={styles.weekdayRow}>
					{['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map(day => (
						<span key={day}>{day}</span>
					))}
				</div>
				<div className={styles.monthGrid}>
					{month.cells.map((cell, index) => {
						if (!cell.date || cell.day === null) {
							return <span key={`empty-${index}`} className={styles.dayEmpty} />
						}

						const statuses = paymentByDate.get(cell.date) ?? []
						const isToday = cell.date === today
						const hasOverdue = statuses.includes('overdue')
						const hasDue = statuses.includes('due')
						const hasPaid = statuses.includes('paid')

						return (
							<span
								key={cell.date}
								className={[
									styles.dayCell,
									isToday ? styles.dayToday : '',
									hasOverdue ? styles.dayOverdue : '',
									!hasOverdue && hasDue ? styles.dayDue : '',
									!hasOverdue && !hasDue && hasPaid ? styles.dayPaid : '',
								]
									.filter(Boolean)
									.join(' ')}
								title={
									statuses.length > 0
										? statuses
												.map(status => PAYMENT_STATUS_LABEL[status])
												.join(', ')
										: undefined
								}
							>
								{cell.day}
							</span>
						)
					})}
				</div>
				<ul className={styles.legend}>
					<li>
						<i className={styles.dotDue} /> К оплате
					</li>
					<li>
						<i className={styles.dotOverdue} /> Просрочено
					</li>
					<li>
						<i className={styles.dotPaid} /> Оплачено
					</li>
					<li>
						<i className={styles.dotToday} /> Сегодня
					</li>
				</ul>
			</section>
		</div>
	)
}
