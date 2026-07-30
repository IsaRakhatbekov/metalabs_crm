/**
 * Обзор директора: финансы, посещаемость, динамика студентов.
 */

import { getGroups } from '@/entities/group'
import { getLessons } from '@/entities/lesson'
import {
	calcMonthPaymentBuckets,
	calcUpcomingPayments,
	getPayments,
	resolveEffectivePaymentAmount,
} from '@/entities/payment'
import { getStudents } from '@/entities/student'
import { DirectorAttendanceChart } from './DirectorAttendanceChart'
import { DirectorPaymentsCharts } from './DirectorPaymentsCharts'
import { DirectorStudentsChart } from './DirectorStudentsChart'
import styles from './page.module.scss'

const UPCOMING_WINDOW_DAYS = 3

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

function formatRuDate(value: string): string {
	const [year, month, day] = value.split('-')
	if (!year || !month || !day) return value
	return `${day}.${month}.${year}`
}

export default async function DirectorPage() {
	const today = todayValue()
	const currentMonth = monthPrefix(today)

	const [groups, students, lessons, payments] = await Promise.all([
		getGroups(),
		getStudents(),
		getLessons(),
		getPayments(),
	])

	const studentsById = new Map(students.map(student => [student.id, student]))
	const groupsById = new Map(groups.map(group => [group.id, group]))
	const groupPriceByStudentId = new Map<string, number>()

	for (const student of students) {
		const group = groupsById.get(student.groupId)
		if (group) {
			groupPriceByStudentId.set(student.id, group.price)
		}
	}

	const paymentBuckets = calcMonthPaymentBuckets(
		payments,
		today,
		currentMonth,
		groupPriceByStudentId,
	)
	const incomePlan = payments.reduce((sum, payment) => {
		const groupPrice = groupPriceByStudentId.get(payment.studentId)
		return (
			sum +
			resolveEffectivePaymentAmount(payment, groupPrice, currentMonth).amount
		)
	}, 0)

	const upcomingPayments = calcUpcomingPayments(
		payments,
		today,
		UPCOMING_WINDOW_DAYS,
		groupPriceByStudentId,
	)
	const upcomingRows = upcomingPayments.map(row => {
		const student = studentsById.get(row.studentId)
		return {
			paymentId: row.paymentId,
			studentId: row.studentId,
			fullName: student?.fullName ?? row.studentId,
			phone: student?.phone ?? '—',
			kind: 'awaiting' as const,
			date: row.dueDate,
			daysUntilDue: row.daysUntilDue,
		}
	})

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
			monthlyIncomeMap.set(
				key,
				(monthlyIncomeMap.get(key) ?? 0) + record.amount,
			)
		}
	}
	const monthlyIncome = [...monthlyIncomeMap.entries()].map(([key, amount]) => {
		const [y, m] = key.split('-')
		const labelDate = new Date(Number(y), Number(m) - 1, 1)
		return {
			key,
			label: labelDate
				.toLocaleDateString('ru-RU', { month: 'short' })
				.replace('.', ''),
			amount,
		}
	})

	const monthTitle = `${currentMonth.slice(5)}.${currentMonth.slice(0, 4)}`

	const attendanceLessons = lessons
		.filter(lesson => lesson.attendance.length > 0)
		.map(lesson => ({
			date: lesson.date,
			groupId: lesson.groupId,
			present: lesson.attendance.filter(item => item.status === 'present')
				.length,
			absent: lesson.attendance.filter(item => item.status === 'absent').length,
		}))

	const attendanceGroups = groups
		.filter(group => group.status !== 'archived')
		.map(group => ({ id: group.id, name: group.name }))
		.sort((a, b) => a.name.localeCompare(b.name, 'ru'))

	return (
		<div className={styles.page}>
			<header className={styles.header}>
				<h1 className={styles.pageTitle}>Обзор</h1>
				<p className={styles.pageDate}>{formatRuDate(today)}</p>
			</header>

			<DirectorPaymentsCharts
				monthLabel={monthTitle}
				paidStudentCount={paymentBuckets.paid.studentCount}
				paidAmountSum={paymentBuckets.paid.amountSum}
				awaitingStudentCount={paymentBuckets.awaiting.studentCount}
				awaitingAmountSum={paymentBuckets.awaiting.amountSum}
				overdueStudentCount={paymentBuckets.overdue.studentCount}
				overdueAmountSum={paymentBuckets.overdue.amountSum}
				incomePlan={incomePlan}
				monthlyIncome={monthlyIncome}
				students={paymentBuckets.rows.map(row => {
					const student = studentsById.get(row.studentId)
					return {
						paymentId: row.paymentId,
						studentId: row.studentId,
						fullName: student?.fullName ?? row.studentId,
						phone: student?.phone ?? '—',
						kind: row.kind,
						date: row.date,
					}
				})}
				upcomingRows={upcomingRows}
			/>

			<DirectorAttendanceChart
				today={today}
				lessons={attendanceLessons}
				groups={attendanceGroups}
			/>

			<DirectorStudentsChart
				today={today}
				students={students.map(student => ({
					enrolledAt: student.enrolledAt,
					status: student.status,
					statusChangedAt: student.statusChangedAt,
				}))}
			/>
		</div>
	)
}
