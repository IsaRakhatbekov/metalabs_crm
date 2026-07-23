/** Сводка раздела студентов: KPI, должники, риск по учёбе. */

import type { GroupFull } from '@/entities/group'
import {
	calcAdmissionIndicators,
	calcStudentStudyRisk,
	DEFAULT_ADMISSION_THRESHOLD,
	type HomeworkFull,
	type StudyRiskLevel,
} from '@/entities/homework'
import {
	calcStudentAttendancePercent,
	type LessonFull,
} from '@/entities/lesson'
import {
	calcMonthPaymentBuckets,
	type PaymentFull,
} from '@/entities/payment'
import type { StudentFull } from './types'

export type StudentsDebtorRow = {
	paymentId: string
	studentId: string
	fullName: string
	phone: string
	date: string
	dateLabel: string
}

export type StudentsRiskRow = {
	studentId: string
	fullName: string
	groupName: string
	attendancePercent: number
	homeworkPercent: number
	examPercent: number
	level: Exclude<StudyRiskLevel, 'ok'>
	levelLabel: string
}

export type StudentsDashboardSummaryItem = {
	label: string
	value: number
}

export type StudentsDashboard = {
	summary: StudentsDashboardSummaryItem[]
	debtorRows: StudentsDebtorRow[]
	debtorsCount: number
	riskRows: StudentsRiskRow[]
	criticalCount: number
	strugglingCount: number
}

const RISK_LABEL: Record<Exclude<StudyRiskLevel, 'ok'>, string> = {
	struggling: 'Хромает',
	critical: 'Плохо',
}

function formatRuDate(value: string): string {
	const [year, month, day] = value.split('-')
	if (!year || !month || !day) return value
	return `${day}.${month}.${year}`
}

function buildRiskRows(
	students: StudentFull[],
	groupById: Map<string, string>,
	lessonsByGroup: Map<string, LessonFull[]>,
	homeworksByGroup: Map<string, HomeworkFull[]>,
): { riskRows: StudentsRiskRow[]; admittedCount: number } {
	const riskRows: StudentsRiskRow[] = []
	let admittedCount = 0

	for (const student of students) {
		if (student.status !== 'active') continue

		const lessons = lessonsByGroup.get(student.groupId) ?? []
		const homeworks = homeworksByGroup.get(student.groupId) ?? []
		const attendancePercent = calcStudentAttendancePercent(student.id, lessons)
		const admission = calcAdmissionIndicators(
			student.id,
			attendancePercent,
			homeworks,
			DEFAULT_ADMISSION_THRESHOLD,
		)
		const level = calcStudentStudyRisk(admission)

		if (level === 'ok') {
			admittedCount += 1
			continue
		}

		riskRows.push({
			studentId: student.id,
			fullName: student.fullName,
			groupName: groupById.get(student.groupId) ?? student.groupId,
			attendancePercent: admission.attendancePercent,
			homeworkPercent: admission.homeworkPercent,
			examPercent: admission.examPercent,
			level,
			levelLabel: RISK_LABEL[level],
		})
	}

	riskRows.sort((a, b) => {
		if (a.level !== b.level) {
			return a.level === 'critical' ? -1 : 1
		}
		const minA = Math.min(a.attendancePercent, a.homeworkPercent, a.examPercent)
		const minB = Math.min(b.attendancePercent, b.homeworkPercent, b.examPercent)
		return minA - minB
	})

	return { riskRows, admittedCount }
}

export function buildStudentsDashboard(input: {
	students: StudentFull[]
	groups: GroupFull[]
	lessons: LessonFull[]
	homeworks: HomeworkFull[]
	payments: PaymentFull[]
	today: string
}): StudentsDashboard {
	const { students, groups, lessons, homeworks, payments, today } = input

	const groupById = new Map(groups.map(group => [group.id, group.name]))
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

	const { riskRows, admittedCount } = buildRiskRows(
		students,
		groupById,
		lessonsByGroup,
		homeworksByGroup,
	)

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
			{ label: 'Допуск к стажировке', value: admittedCount },
			{ label: 'Без допуска к стажировке', value: riskRows.length },
		],
		debtorRows,
		debtorsCount: paymentBuckets.overdue.studentCount,
		riskRows,
		criticalCount: riskRows.filter(row => row.level === 'critical').length,
		strugglingCount: riskRows.filter(row => row.level === 'struggling').length,
	}
}
