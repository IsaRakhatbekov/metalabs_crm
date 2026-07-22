/** Строки таблицы студентов группы с уровнем риска. */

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
import type { StudentFull } from '@/entities/student'

const RISK_LABEL: Record<StudyRiskLevel, string> = {
	ok: 'Норма',
	struggling: 'Хромает',
	critical: 'Плохо',
}

export type GroupStudentRow = {
	studentId: string
	fullName: string
	attendancePercent: number
	homeworkPercent: number
	examPercent: number
	level: StudyRiskLevel
	levelLabel: string
}

export function buildGroupStudentRows(
	students: StudentFull[],
	lessons: LessonFull[],
	homeworks: HomeworkFull[],
): GroupStudentRow[] {
	return students
		.slice()
		.sort((a, b) => a.fullName.localeCompare(b.fullName, 'ru'))
		.map(student => {
			const attendancePercent = calcStudentAttendancePercent(
				student.id,
				lessons,
			)
			const admission = calcAdmissionIndicators(
				student.id,
				attendancePercent,
				homeworks,
				DEFAULT_ADMISSION_THRESHOLD,
			)
			const level = calcStudentStudyRisk(admission)

			return {
				studentId: student.id,
				fullName: student.fullName,
				attendancePercent: admission.attendancePercent,
				homeworkPercent: admission.homeworkPercent,
				examPercent: admission.examPercent,
				level,
				levelLabel: RISK_LABEL[level],
			}
		})
}
