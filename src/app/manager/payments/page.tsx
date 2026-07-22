/** Оплаты менеджера: очередь месяца и фиксация факта оплаты. */

import { getGroups } from '@/entities/group'
import { calcMonthPaymentBuckets, getPayments } from '@/entities/payment'
import { getStudents } from '@/entities/student'
import {
	ManagerPaymentsBoard,
	type ManagerPaymentRow,
} from './ManagerPaymentsBoard'
import styles from './page.module.scss'

function todayValue(): string {
	const now = new Date()
	const y = now.getFullYear()
	const m = String(now.getMonth() + 1).padStart(2, '0')
	const d = String(now.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

export default async function ManagerPaymentsPage() {
	const today = todayValue()
	const [payments, students, groups] = await Promise.all([
		getPayments(),
		getStudents(),
		getGroups(),
	])

	const studentsById = new Map(students.map(student => [student.id, student]))
	const groupsById = new Map(groups.map(group => [group.id, group.name]))
	const buckets = calcMonthPaymentBuckets(payments, today)

	const rows: ManagerPaymentRow[] = buckets.rows.map(row => {
		const student = studentsById.get(row.studentId)
		return {
			paymentId: row.paymentId,
			studentId: row.studentId,
			fullName: student?.fullName ?? row.studentId,
			phone: student?.phone ?? '—',
			groupName: student
				? (groupsById.get(student.groupId) ?? student.groupId)
				: '—',
			kind: row.kind,
			amount: row.amount,
			date: row.date,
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
