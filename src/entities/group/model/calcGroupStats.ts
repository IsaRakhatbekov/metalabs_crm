/** Агрегаты метрик группы для деталки. */

import type { HomeworkFull } from '@/entities/homework'
import { calcAdmissionIndicators } from '@/entities/homework'
import type { LessonFull } from '@/entities/lesson'
import { calcStudentAttendancePercent } from '@/entities/lesson'
import type { StudentFull } from '@/entities/student'

export type GroupAttendancePoint = {
	date: string
	label: string
	present: number
	absent: number
}

export type GroupScorePoint = {
	id: string
	label: string
	percent: number
}

/** Точка графика: один урок текущего месяца. */
export type GroupMonthLessonPoint = {
	lessonId: string
	date: string
	label: string
	topic: string
	attendancePercent: number | null
	homeworkPercent: number | null
}

export type GroupStats = {
	attendancePercent: number
	homeworkPercent: number
	examPercent: number
	attendanceSeries: GroupAttendancePoint[]
	homeworkSeries: GroupScorePoint[]
	examSeries: GroupScorePoint[]
	monthLabel: string
	monthLessonSeries: GroupMonthLessonPoint[]
}

const MONTH_LABELS = [
	'Январь',
	'Февраль',
	'Март',
	'Апрель',
	'Май',
	'Июнь',
	'Июль',
	'Август',
	'Сентябрь',
	'Октябрь',
	'Ноябрь',
	'Декабрь',
] as const

function formatShortDate(value: string): string {
	const [year, month, day] = value.split('-')
	if (!year || !month || !day) return value
	return `${Number(day)}.${month}`
}

function currentMonthPrefix(now = new Date()): string {
	const y = now.getFullYear()
	const m = String(now.getMonth() + 1).padStart(2, '0')
	return `${y}-${m}`
}

function formatMonthLabel(now = new Date()): string {
	return `${MONTH_LABELS[now.getMonth()]} ${now.getFullYear()}`
}

function calcLessonAttendancePercent(lesson: LessonFull): number | null {
	if (lesson.attendance.length === 0) return null
	const present = lesson.attendance.filter(item => item.status === 'present').length
	return Math.round((present / lesson.attendance.length) * 100)
}

function average(values: number[]): number {
	if (values.length === 0) return 0
	return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length)
}

function isAssigned(homework: HomeworkFull, studentId: string): boolean {
	if (homework.assignedStudentIds === null) return true
	return homework.assignedStudentIds.includes(studentId)
}

function calcHomeworkItemPercent(
	homework: HomeworkFull,
	studentIds: string[],
): number {
	const assigned = studentIds.filter(id => isAssigned(homework, id))
	if (assigned.length === 0 || homework.maxScore < 1) return 0

	const percents = assigned.map(studentId => {
		const submission = homework.submissions.find(item => item.studentId === studentId)
		return Math.min(
			100,
			Math.round(((submission?.score ?? 0) / homework.maxScore) * 100),
		)
	})

	return average(percents)
}

function truncateLabel(value: string, max = 18): string {
	const trimmed = value.trim()
	if (trimmed.length <= max) return trimmed
	return `${trimmed.slice(0, max - 1)}…`
}

export function calcGroupStats(
	students: StudentFull[],
	lessons: LessonFull[],
	homeworks: HomeworkFull[],
): GroupStats {
	const studentIds = students.map(student => student.id)

	const admissionRows = students.map(student => {
		const attendancePercent = calcStudentAttendancePercent(student.id, lessons)
		return calcAdmissionIndicators(student.id, attendancePercent, homeworks)
	})

	const attendanceSeries: GroupAttendancePoint[] = lessons
		.filter(lesson => lesson.attendance.length > 0)
		.slice()
		.sort((a, b) => a.date.localeCompare(b.date))
		.map(lesson => {
			const present = lesson.attendance.filter(item => item.status === 'present').length
			const absent = lesson.attendance.filter(item => item.status === 'absent').length
			return {
				date: lesson.date,
				label: formatShortDate(lesson.date),
				present,
				absent,
			}
		})

	const homeworkSeries = homeworks
		.filter(homework => homework.type === 'regular')
		.map(homework => ({
			id: homework.id,
			label: truncateLabel(homework.title),
			percent: calcHomeworkItemPercent(homework, studentIds),
		}))

	const examSeries = homeworks
		.filter(homework => homework.type === 'exam')
		.map(homework => ({
			id: homework.id,
			label: truncateLabel(homework.title),
			percent: calcHomeworkItemPercent(homework, studentIds),
		}))

	const monthPrefix = currentMonthPrefix()
	const homeworkByLessonId = new Map(
		homeworks
			.filter(homework => homework.type === 'regular' && homework.lessonId)
			.map(homework => [homework.lessonId as string, homework]),
	)

	const monthLessonSeries: GroupMonthLessonPoint[] = lessons
		.filter(lesson => lesson.date.startsWith(monthPrefix))
		.slice()
		.sort((a, b) => a.date.localeCompare(b.date))
		.map(lesson => {
			const homework = homeworkByLessonId.get(lesson.id)
			return {
				lessonId: lesson.id,
				date: lesson.date,
				label: formatShortDate(lesson.date),
				topic: lesson.topic,
				attendancePercent: calcLessonAttendancePercent(lesson),
				homeworkPercent: homework
					? calcHomeworkItemPercent(homework, studentIds)
					: null,
			}
		})

	return {
		attendancePercent: average(admissionRows.map(row => row.attendancePercent)),
		homeworkPercent: average(admissionRows.map(row => row.homeworkPercent)),
		examPercent: average(admissionRows.map(row => row.examPercent)),
		attendanceSeries,
		homeworkSeries,
		examSeries,
		monthLabel: formatMonthLabel(),
		monthLessonSeries,
	}
}
