/** Оплаты менеджера: очередь месяца, напоминание за 3 дня и фиксация факта оплаты. */

import { getGroups } from '@/entities/group'
import {
	calcMonthPaymentBuckets,
	calcUpcomingPayments,
	collectActiveDeferrals,
	getPayments,
} from '@/entities/payment'
import { getStudents } from '@/entities/student'
import { getCurrentUser } from '@/features/auth'
import {
	ManagerPaymentsBoard,
	type ManagerDeferredRow,
	type ManagerPaymentRow,
} from './ManagerPaymentsBoard'
import styles from './page.module.scss'

const UPCOMING_WINDOW_DAYS = 3

function todayValue(): string {
	const now = new Date()
	const y = now.getFullYear()
	const m = String(now.getMonth() + 1).padStart(2, '0')
	const d = String(now.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

function formatRuDate(value: string): string {
	const [year, month, day] = value.split('-')
	if (!year || !month || !day) return value
	return `${day}.${month}.${year}`
}

export default async function ManagerPaymentsPage() {
	const today = todayValue()
	const [user, payments, students, groups] = await Promise.all([
		getCurrentUser(),
		getPayments(),
		getStudents(),
		getGroups(),
	])

	const studentsById = new Map(students.map(student => [student.id, student]))
	const groupsById = new Map(groups.map(group => [group.id, group.name]))
	const groupPriceByStudentId = new Map<string, number>()
	const groupPriceById = new Map(groups.map(group => [group.id, group.price]))
	for (const student of students) {
		const price = groupPriceById.get(student.groupId)
		if (price != null) {
			groupPriceByStudentId.set(student.id, price)
		}
	}

	const buckets = calcMonthPaymentBuckets(payments, today)

	const rows: ManagerPaymentRow[] = buckets.rows.map(row => {
		const student = studentsById.get(row.studentId)
		return {
			paymentId: row.paymentId,
			studentId: row.studentId,
			fullName: student?.fullName ?? row.studentId,
			phone: student?.phone ?? '—',
			groupId: student?.groupId ?? '',
			groupName: student
				? (groupsById.get(student.groupId) ?? student.groupId)
				: '—',
			kind: row.kind,
			amount: row.amount,
			date: row.date,
			paidAmount: row.paidAmount,
			dueAmount: row.dueAmount,
		}
	})

	const deferredRows: ManagerDeferredRow[] = collectActiveDeferrals(
		payments,
		today,
	).map(row => {
		const student = studentsById.get(row.studentId)
		return {
			paymentId: row.paymentId,
			studentId: row.studentId,
			fullName: student?.fullName ?? row.studentId,
			phone: student?.phone ?? '—',
			groupId: student?.groupId ?? '',
			groupName: student
				? (groupsById.get(student.groupId) ?? student.groupId)
				: '—',
			toDate: row.toDate,
			toDateLabel: formatRuDate(row.toDate),
			note: row.note,
		}
	})

	const upcoming = calcUpcomingPayments(
		payments,
		today,
		UPCOMING_WINDOW_DAYS,
		groupPriceByStudentId,
	)

	const upcomingRows: ManagerPaymentRow[] = upcoming.map(row => {
		const student = studentsById.get(row.studentId)
		return {
			paymentId: row.paymentId,
			studentId: row.studentId,
			fullName: student?.fullName ?? row.studentId,
			phone: student?.phone ?? '—',
			groupId: student?.groupId ?? '',
			groupName: student
				? (groupsById.get(student.groupId) ?? student.groupId)
				: '—',
			kind: 'awaiting',
			amount: row.amount,
			date: row.dueDate,
			daysUntilDue: row.daysUntilDue,
		}
	})

	const monthTitle = `${buckets.month.slice(5)}.${buckets.month.slice(0, 4)}`

	return (
		<section className={styles.page}>
			<header className={styles.header}>
				<h1 className={styles.title}>Оплаты</h1>
				<p className={styles.month}>{monthTitle}</p>
			</header>

			<ManagerPaymentsBoard
				rows={rows}
				upcomingRows={upcomingRows}
				deferredRows={deferredRows}
				groups={groups.map(group => ({ id: group.id, name: group.name }))}
				today={today}
				recordedBy={user?.profileId ?? ''}
				summary={{
					overdueCount: buckets.overdue.studentCount,
					overdueSum: buckets.overdue.amountSum,
					awaitingCount: buckets.awaiting.studentCount,
					awaitingSum: buckets.awaiting.amountSum,
					paidCount: buckets.paid.studentCount,
					paidSum: buckets.paid.amountSum,
				}}
			/>
		</section>
	)
}
