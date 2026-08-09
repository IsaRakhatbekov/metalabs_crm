/** Сводка раздела студентов: KPI, должники, отсрочки. */

import {
	calcMonthPaymentBuckets,
	collectActiveDeferrals,
	type PaymentFull,
} from '@/entities/payment'
import type { StudentFull } from './types'

export type StudentsDebtorRow = {
	paymentId: string
	studentId: string
	fullName: string
	phone: string
	groupId: string
	groupName: string
	date: string
	dateLabel: string
	/** Остаток долга (вся сумма, если оплаты не было; разница, если частично оплатил). */
	amount: number
	/** Уже оплачено в счёт этого месяца — только при частичной оплате. */
	paidAmount?: number
	/** Полная плановая сумма месяца — вместе с paidAmount. */
	dueAmount?: number
}

export type StudentsDeferralRow = {
	paymentId: string
	studentId: string
	fullName: string
	phone: string
	toDate: string
	toDateLabel: string
	note: string | null
}

export type StudentsDashboardSummaryItem = {
	label: string
	value: number
}

export type StudentsDashboard = {
	summary: StudentsDashboardSummaryItem[]
	debtorRows: StudentsDebtorRow[]
	debtorsCount: number
	deferredRows: StudentsDeferralRow[]
}

function formatRuDate(value: string): string {
	const [year, month, day] = value.split('-')
	if (!year || !month || !day) return value
	return `${day}.${month}.${year}`
}

export function buildStudentsDashboard(input: {
	students: StudentFull[]
	payments: PaymentFull[]
	today: string
	groups: { id: string; name: string }[]
}): StudentsDashboard {
	const { students, payments, today, groups } = input

	const studentsById = new Map(students.map(student => [student.id, student]))
	const groupNameById = new Map(groups.map(group => [group.id, group.name]))

	const paymentBuckets = calcMonthPaymentBuckets(payments, today)
	const debtorRows = paymentBuckets.rows
		.filter(row => row.kind === 'overdue')
		.map(row => {
			const student = studentsById.get(row.studentId)
			return {
				paymentId: row.paymentId,
				studentId: row.studentId,
				fullName: student?.fullName ?? row.studentId,
				phone: student?.phone ?? '—',
				groupId: student?.groupId ?? '',
				groupName: student
					? (groupNameById.get(student.groupId) ?? student.groupId)
					: '—',
				date: row.date,
				dateLabel: formatRuDate(row.date),
				amount: row.amount,
				paidAmount: row.paidAmount,
				dueAmount: row.dueAmount,
			}
		})

	const deferredRows = collectActiveDeferrals(payments, today).map(row => {
		const student = studentsById.get(row.studentId)
		return {
			paymentId: row.paymentId,
			studentId: row.studentId,
			fullName: student?.fullName ?? row.studentId,
			phone: student?.phone ?? '—',
			toDate: row.toDate,
			toDateLabel: formatRuDate(row.toDate),
			note: row.note,
		}
	})

	const activeCount = students.filter(student => student.status === 'active').length

	return {
		summary: [
			{ label: 'Всего студентов', value: students.length },
			{ label: 'Сейчас учатся', value: activeCount },
			{ label: 'Долг по оплате', value: paymentBuckets.overdue.studentCount },
		],
		debtorRows,
		debtorsCount: paymentBuckets.overdue.studentCount,
		deferredRows,
	}
}
