/**
 * Публичные агрегаты школы для витрины.
 * Без ФИО, телефонов и индивидуальных «ниже порога».
 */

import {
	calcAdmissionIndicators,
	DEFAULT_ADMISSION_THRESHOLD,
	type HomeworkFull,
} from '@/entities/homework'
import {
	calcStudentAttendancePercent,
	type LessonFull,
} from '@/entities/lesson'
import type { StudentFull } from './types'

export type ShowcaseStats = {
	activeStudents: number
	graduates: number
	/** Доля активных с допуском к стажировке, % */
	admittedPercent: number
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
	homeworks: HomeworkFull[]
	publishedWorks: number
	threshold?: number
}): ShowcaseStats {
	const threshold = input.threshold ?? DEFAULT_ADMISSION_THRESHOLD
	const active = input.students.filter(student => student.status === 'active')
	const graduates = input.students.filter(
		student => student.status === 'completed',
	).length

	const attendanceValues: number[] = []
	let admittedCount = 0

	for (const student of active) {
		const attendancePercent = calcStudentAttendancePercent(
			student.id,
			input.lessons,
		)
		attendanceValues.push(attendancePercent)

		const admission = calcAdmissionIndicators(
			student.id,
			attendancePercent,
			input.homeworks,
			threshold,
		)
		if (admission.admitted) admittedCount += 1
	}

	return {
		activeStudents: active.length,
		graduates,
		admittedPercent:
			active.length === 0
				? 0
				: Math.round((admittedCount / active.length) * 100),
		attendancePercent: average(attendanceValues),
		publishedWorks: input.publishedWorks,
	}
}
