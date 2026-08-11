/** Рейтинг активных студентов группы: балл = среднее посещаемости и ДЗ, места по убыванию. */

import type { GroupStudentRow } from './buildGroupStudentRows'

export type GroupRatingRow = {
	studentId: string
	fullName: string
	attendancePercent: number
	homeworkPercent: number
	score: number
	place: number
}

export function buildGroupRating(rows: GroupStudentRow[]): GroupRatingRow[] {
	return rows
		.filter(row => row.status === 'active')
		.map(row => ({
			studentId: row.studentId,
			fullName: row.fullName,
			attendancePercent: row.attendancePercent,
			homeworkPercent: row.homeworkPercent,
			score: Math.round((row.attendancePercent + row.homeworkPercent) / 2),
		}))
		.sort((a, b) => b.score - a.score || a.fullName.localeCompare(b.fullName, 'ru'))
		.map((row, index) => ({ ...row, place: index + 1 }))
}
