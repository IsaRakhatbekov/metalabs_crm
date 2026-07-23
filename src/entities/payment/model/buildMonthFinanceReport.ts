/** Сводка финансового отчёта за месяц: бакеты + обогащённые строки. */

import type { GroupFull } from '@/entities/group'
import type { StudentFull } from '@/entities/student'
import {
	calcMonthPaymentBuckets,
	type MonthPaymentBuckets,
	type MonthPaymentKind,
} from './calcMonthPaymentBuckets'
import {
	calcMonthlyIncomeSeries,
	type MonthlyIncomePoint,
} from './calcMonthlyIncomeSeries'
import type { PaymentFull } from './types'

export type MonthFinanceReportRow = {
	paymentId: string
	studentId: string
	fullName: string
	phone: string
	groupId: string
	groupName: string
	kind: MonthPaymentKind
	amount: number
	date: string
}

export type MonthFinanceReport = {
	month: string
	/** Плановая сумма месяца = сумма amount по всем профилям */
	incomePlan: number
	/** % собранного от плана (paid / plan) */
	collectionPercent: number
	buckets: MonthPaymentBuckets
	rows: MonthFinanceReportRow[]
	incomeSeries: MonthlyIncomePoint[]
}

const KIND_ORDER: Record<MonthPaymentKind, number> = {
	overdue: 0,
	awaiting: 1,
	paid: 2,
}

export function buildMonthFinanceReport(input: {
	payments: PaymentFull[]
	students: StudentFull[]
	groups: GroupFull[]
	asOf: string
	month: string
}): MonthFinanceReport {
	const { payments, students, groups, asOf, month } = input

	const studentsById = new Map(students.map(student => [student.id, student]))
	const groupsById = new Map(groups.map(group => [group.id, group.name]))

	const buckets = calcMonthPaymentBuckets(payments, asOf, month)
	const incomePlan = payments.reduce((sum, payment) => sum + payment.amount, 0)
	const collectionPercent =
		incomePlan > 0
			? Math.min(100, Math.round((buckets.paid.amountSum / incomePlan) * 100))
			: 0

	const rows = buckets.rows
		.map(row => {
			const student = studentsById.get(row.studentId)
			const groupId = student?.groupId ?? ''
			return {
				paymentId: row.paymentId,
				studentId: row.studentId,
				fullName: student?.fullName ?? row.studentId,
				phone: student?.phone ?? '—',
				groupId,
				groupName: groupId
					? (groupsById.get(groupId) ?? groupId)
					: '—',
				kind: row.kind,
				amount: row.amount,
				date: row.date,
			}
		})
		.sort(
			(a, b) =>
				KIND_ORDER[a.kind] - KIND_ORDER[b.kind] ||
				a.fullName.localeCompare(b.fullName, 'ru'),
		)

	const incomeSeries = calcMonthlyIncomeSeries(payments, month, 5)

	return {
		month,
		incomePlan,
		collectionPercent,
		buckets,
		rows,
		incomeSeries,
	}
}
