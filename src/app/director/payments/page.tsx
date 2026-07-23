/** Раздел оплат директора: KPI месяца, динамика, таблица статусов. */

import {
	buildMonthFinanceReport,
	getPayments,
} from '@/entities/payment'
import { getGroups } from '@/entities/group'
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

export default async function DirectorPaymentsPage() {
	const today = todayValue()
	const month = today.slice(0, 7)

	const [payments, students, groups] = await Promise.all([
		getPayments(),
		getStudents(),
		getGroups(),
	])

	const report = buildMonthFinanceReport({
		payments,
		students,
		groups,
		asOf: today,
		month,
	})

	const monthTitle = `${month.slice(5)}.${month.slice(0, 4)}`
	const monthName = new Date(
		Number(month.slice(0, 4)),
		Number(month.slice(5, 7)) - 1,
		1,
	).toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' })
	const monthLabel =
		monthName.charAt(0).toUpperCase() + monthName.slice(1)

	return (
		<section className={styles.page}>
			<header className={styles.header}>
				<h1 className={styles.title}>Оплаты</h1>
				<p className={styles.month}>
					<span className={styles.monthLabel}>Текущий месяц</span>
					<span className={styles.monthValue}>{monthLabel}</span>
				</p>
			</header>

			<DirectorPaymentsCharts
				monthLabel={monthTitle}
				paidStudentCount={report.buckets.paid.studentCount}
				paidAmountSum={report.buckets.paid.amountSum}
				awaitingStudentCount={report.buckets.awaiting.studentCount}
				awaitingAmountSum={report.buckets.awaiting.amountSum}
				overdueStudentCount={report.buckets.overdue.studentCount}
				overdueAmountSum={report.buckets.overdue.amountSum}
				incomePlan={report.incomePlan}
				monthlyIncome={report.incomeSeries}
				students={report.rows.map(row => ({
					paymentId: row.paymentId,
					studentId: row.studentId,
					fullName: row.fullName,
					phone: row.phone,
					kind: row.kind,
					date: row.date,
				}))}
			/>
		</section>
	)
}
