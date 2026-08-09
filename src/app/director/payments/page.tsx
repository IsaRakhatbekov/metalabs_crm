/** Раздел оплат директора: KPI месяца, динамика, таблица статусов. */

import {
	buildMonthFinanceReport,
	calcIncomeSeriesForRange,
	calcUpcomingPayments,
	getPayments,
} from '@/entities/payment'
import { calcExpenseSeriesForRange, getExpenses } from '@/entities/expense'
import {
	buildMonthEmployeeFinanceReport,
	EmployeeFinanceTable,
	getEmployees,
} from '@/entities/employee'
import {
	buildDeductionsByEmployeeId,
	buildExtraLessonsByEmployeeId,
	getAbsenceRecords,
} from '@/entities/employee-attendance'
import { getGroups } from '@/entities/group'
import { getPositions } from '@/entities/position'
import { getStudents } from '@/entities/student'
import { DirectorPaymentsCharts } from '../DirectorPaymentsCharts'
import { DirectorNetChart } from './DirectorNetChart'
import {
	isNetChartPeriod,
	resolveNetChartRange,
	type NetChartPeriod,
} from './resolveNetChartRange'
import styles from './page.module.scss'

const UPCOMING_WINDOW_DAYS = 3
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

function todayValue(): string {
	const now = new Date()
	const y = now.getFullYear()
	const m = String(now.getMonth() + 1).padStart(2, '0')
	const d = String(now.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

type DirectorPaymentsPageProps = {
	searchParams: Promise<{
		netPeriod?: string
		netFrom?: string
		netTo?: string
	}>
}

export default async function DirectorPaymentsPage({
	searchParams,
}: DirectorPaymentsPageProps) {
	const today = todayValue()
	const month = today.slice(0, 7)
	const params = await searchParams

	const netPeriod: NetChartPeriod =
		params.netPeriod && isNetChartPeriod(params.netPeriod)
			? params.netPeriod
			: '6m'
	const netFrom = params.netFrom && DATE_RE.test(params.netFrom) ? params.netFrom : ''
	const netTo = params.netTo && DATE_RE.test(params.netTo) ? params.netTo : ''

	const [payments, students, groups, employees, positions, absenceRecords, expenses] =
		await Promise.all([
			getPayments(),
			getStudents(),
			getGroups(),
			getEmployees({ status: 'active' }),
			getPositions(),
			getAbsenceRecords(),
			getExpenses(),
		])

	const positionNameById = new Map(
		positions.map(position => [position.id, position.name]),
	)

	const absenceDeductionsByEmployeeId = buildDeductionsByEmployeeId(
		absenceRecords,
		month,
	)
	const extraLessonsByEmployeeId = buildExtraLessonsByEmployeeId(
		absenceRecords,
		month,
	)

	const employeeFinanceRows = buildMonthEmployeeFinanceReport(
		employees,
		month,
		positionNameById,
		absenceDeductionsByEmployeeId,
		extraLessonsByEmployeeId,
	)

	const report = buildMonthFinanceReport({
		payments,
		students,
		groups,
		asOf: today,
		month,
	})

	const studentsById = new Map(students.map(student => [student.id, student]))
	const groupPriceByStudentId = new Map<string, number>()
	const groupPriceById = new Map(groups.map(group => [group.id, group.price]))
	for (const student of students) {
		const price = groupPriceById.get(student.groupId)
		if (price != null) {
			groupPriceByStudentId.set(student.id, price)
		}
	}

	const upcoming = calcUpcomingPayments(
		payments,
		today,
		UPCOMING_WINDOW_DAYS,
		groupPriceByStudentId,
	)
	const upcomingRows = upcoming.map(row => {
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

	const netRange = resolveNetChartRange(netPeriod, today, netFrom, netTo)
	const incomeSeries = calcIncomeSeriesForRange(
		payments,
		netRange.dateFrom,
		netRange.dateTo,
		netRange.granularity,
	)
	const expenseSeries = calcExpenseSeriesForRange(
		expenses,
		netRange.dateFrom,
		netRange.dateTo,
		netRange.granularity,
	)
	const netPoints = incomeSeries.map((point, index) => {
		const expenseAmount = expenseSeries[index]?.amount ?? 0
		return {
			key: point.key,
			label: point.label,
			income: point.amount,
			expense: expenseAmount,
			net: point.amount - expenseAmount,
		}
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

			<section className={styles.section}>
				<div className={styles.sectionHead}>
					<h2 className={styles.sectionTitle}>Сотрудники</h2>
					<span className={styles.sectionHint}>{monthLabel}</span>
				</div>
				<EmployeeFinanceTable
					rows={employeeFinanceRows}
					employeeBasePath='/director/employees'
				/>
			</section>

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
				upcomingRows={upcomingRows}
			/>

			<DirectorNetChart
				points={netPoints}
				period={netPeriod}
				customFrom={netFrom}
				customTo={netTo}
			/>
		</section>
	)
}
