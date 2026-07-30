/** Сводка раздела студентов: KPI, должники. */

import { calcMonthPaymentBuckets, type PaymentFull } from '@/entities/payment'
import type { StudentFull } from './types'

export type StudentsDebtorRow = {
	paymentId: string
	studentId: string
	fullName: string
	phone: string
	date: string
	dateLabel: string
}

export type StudentsDashboardSummaryItem = {
	label: string
	value: number
}

export type StudentsDashboard = {
	summary: StudentsDashboardSummaryItem[]
	debtorRows: StudentsDebtorRow[]
	debtorsCount: number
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
}): StudentsDashboard {
	const { students, payments, today } = input

	const studentsById = new Map(students.map(student => [student.id, student]))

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
				date: row.date,
				dateLabel: formatRuDate(row.date),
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
	}
}
