/**
 * Публичные агрегаты школы для витрины.
 * Без ФИО, телефонов и индивидуальных «ниже порога».
 */

import { calcStudentAttendancePercent, type LessonFull } from '@/entities/lesson'
import type { StudentFull } from './types'

export type ShowcaseStats = {
	activeStudents: number
	graduates: number
	/** Средняя посещаемость активных, % */
	attendancePercent: number
	publishedWorks: number
}

function average(values: number[]): number {
	if (values.length === 0) return 0
	return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length)
}

export function calcShowcaseStats(input: {
	students: Array<Pick<StudentFull, 'id' | 'status'>>
	lessons: LessonFull[]
	publishedWorks: number
}): ShowcaseStats {
	const active = input.students.filter(student => student.status === 'active')
	const graduates = input.students.filter(
		student => student.status === 'completed',
	).length

	const attendanceValues = active.map(student =>
		calcStudentAttendancePercent(student.id, input.lessons),
	)

	return {
		activeStudents: active.length,
		graduates,
		attendancePercent: average(attendanceValues),
		publishedWorks: input.publishedWorks,
	}
}
