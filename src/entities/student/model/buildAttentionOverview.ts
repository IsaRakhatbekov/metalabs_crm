/** Свод по всем студентам групп: кому нужно внимание, а кто учится нормально. */

import type { GroupFull } from '@/entities/group'
import {
	calcMissedHomework,
	calcReturnedHomework,
	type HomeworkFull,
} from '@/entities/homework'
import {
	calcConsecutiveMissedLessons,
	calcStudentAttendanceCounts,
	calcStudentAttendancePercent,
	type AttendanceCounts,
	type LessonFull,
} from '@/entities/lesson'

/** От скольки пропущенных уроков/несданных ДЗ студент попадает в зону риска. */
export const RISK_MISSED_LESSONS = 2
export const RISK_MISSED_HOMEWORK = 2

export type AttentionSeverity = 'critical' | 'warning' | 'ok'

/** Студент со сводкой посещений/ДЗ и уровнем риска — critical/warning/ok. */
export type AttentionItem = {
	studentId: string
	studentName: string
	groupId: string
	groupName: string
	attendancePercent: number
	attendanceCounts: AttendanceCounts
	missedLessons: number
	missedHomework: number
	returnedHomework: number
	/** Сколько уроков пропущено подряд, считая от последнего прошедшего. */
	consecutiveMissedLessons: number
	severity: AttentionSeverity
}

export function buildAttentionOverview(
	groups: GroupFull[],
	lessonsByGroup: Map<string, LessonFull[]>,
	homeworksByGroup: Map<string, HomeworkFull[]>,
): AttentionItem[] {
	const items: AttentionItem[] = []

	for (const group of groups) {
		const lessons = lessonsByGroup.get(group.id) ?? []
		const homeworks = homeworksByGroup.get(group.id) ?? []

		for (const student of group.students.filter(s => s.status === 'active')) {
			const attendancePercent = calcStudentAttendancePercent(
				student.id,
				lessons,
			)
			const attendanceCounts = calcStudentAttendanceCounts(student.id, lessons)
			const missedLessons = attendanceCounts.total - attendanceCounts.present
			const { missed } = calcMissedHomework(student.id, homeworks)
			const returned = calcReturnedHomework(student.id, homeworks)
			const consecutiveMissed = calcConsecutiveMissedLessons(student.id, lessons)

			const lowAttendance = missedLessons >= RISK_MISSED_LESSONS
			const lowHomework = missed >= RISK_MISSED_HOMEWORK
			const severity: AttentionSeverity =
				lowAttendance && lowHomework
					? 'critical'
					: lowAttendance || lowHomework
						? 'warning'
						: 'ok'

			items.push({
				studentId: student.id,
				studentName: student.name,
				groupId: group.id,
				groupName: group.name,
				attendancePercent,
				attendanceCounts,
				missedLessons,
				missedHomework: missed,
				returnedHomework: returned,
				consecutiveMissedLessons: consecutiveMissed,
				severity,
			})
		}
	}

	return items.sort((a, b) => {
		const scoreA = a.missedLessons + a.missedHomework + a.returnedHomework
		const scoreB = b.missedLessons + b.missedHomework + b.returnedHomework
		return scoreB - scoreA || a.attendancePercent - b.attendancePercent
	})
}

/** Только те, кому нужно внимание (critical/warning) — без «norm». */
export function filterNeedsAttention(items: AttentionItem[]): AttentionItem[] {
	return items.filter(item => item.severity !== 'ok')
}

export type ResolvedAttentionSnapshot = {
	consecutiveMissedLessons: number
	missedLessons: number
	missedHomework: number
}

/**
 * Убирает студентов, чей текущий эпизод риска уже отмечен решённым
 * (entities/attention-resolution) — иначе сотрудники продолжают звонить тому,
 * с кем уже разобрались. Если хоть один из трёх показателей (пропуски подряд,
 * пропуски всего, несданные ДЗ) станет хуже, чем был на момент отметки, — это
 * новый эпизод, и студент снова попадёт в список.
 */
export function filterUnresolvedAttention(
	items: AttentionItem[],
	resolvedSnapshotByStudentId: Map<string, ResolvedAttentionSnapshot>,
): AttentionItem[] {
	return items.filter(item => {
		const resolved = resolvedSnapshotByStudentId.get(item.studentId)
		if (!resolved) return true
		return (
			item.consecutiveMissedLessons > resolved.consecutiveMissedLessons ||
			item.missedLessons > resolved.missedLessons ||
			item.missedHomework > resolved.missedHomework
		)
	})
}
