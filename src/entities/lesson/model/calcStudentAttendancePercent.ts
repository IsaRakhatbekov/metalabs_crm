/** Считает посещаемость студента в % по уже прошедшим урокам. */

import { calcStudentAttendanceCounts } from './calcStudentAttendanceCounts'
import type { LessonFull } from './types'

export function calcStudentAttendancePercent(
	studentId: string,
	lessons: Pick<LessonFull, 'date' | 'attendance'>[],
	today?: string,
): number {
	const { present, total } = calcStudentAttendanceCounts(studentId, lessons, today)

	if (total === 0) return 0

	return Math.min(100, Math.round((present / total) * 100))
}
