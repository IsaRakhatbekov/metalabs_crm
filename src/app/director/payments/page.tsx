/** Раздел оплат директора: KPI месяца, динамика, таблица статусов. */

import {
	calcMonthPaymentBuckets,
	getPayments,
	type PaymentFull,
} from '@/entities/payment'
import { getStudents } from '@/entities/student'
import { DirectorPaymentsCharts } from '../DirectorPaymentsCharts'
import styles from './page.module.scss'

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

function buildMonthlyIncome(payments: PaymentFull[], currentMonth: string) {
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

	return [...monthlyIncomeMap.entries()].map(([key, amount]) => {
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
}

export default async function DirectorPaymentsPage() {
	const today = todayValue()
	const currentMonth = monthPrefix(today)

	const [payments, students] = await Promise.all([getPayments(), getStudents()])
	const studentsById = new Map(students.map(student => [student.id, student]))
	const paymentBuckets = calcMonthPaymentBuckets(payments, today)
	const incomePlan = payments.reduce((sum, payment) => sum + payment.amount, 0)
	const monthlyIncome = buildMonthlyIncome(payments, currentMonth)
	const monthTitle = `${currentMonth.slice(5)}.${currentMonth.slice(0, 4)}`

	return (
		<section className={styles.page}>
			<header className={styles.header}>
				<h1 className={styles.title}>Оплаты</h1>
				<p className={styles.month}>{monthTitle}</p>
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
			/>
		</section>
	)
}
