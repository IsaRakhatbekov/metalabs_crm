/** Собирает CalendarModel из уроков, групп и (опционально) оплат. */

import type { ClassroomFull } from '@/entities/classroom'
import type { GroupFull } from '@/entities/group'
import type { LessonFull } from '@/entities/lesson'
import type {
	CalendarAdvanceItem,
	CalendarDay,
	CalendarGroupStart,
	CalendarLessonItem,
	CalendarModel,
	CalendarPaymentItem,
	CalendarViewMode,
} from './types'

export type BuildCalendarInput = {
	mode: CalendarViewMode
	range: {
		from: string
		to: string
	}
	lessons: LessonFull[]
	groups: GroupFull[]
	classrooms?: ClassroomFull[]
	payments?: CalendarPaymentItem[]
	advances?: CalendarAdvanceItem[]
}

function parseDate(value: string): Date {
	const [year, month, day] = value.split('-').map(Number)
	return new Date(year, month - 1, day)
}

function formatDate(date: Date): string {
	const y = date.getFullYear()
	const m = String(date.getMonth() + 1).padStart(2, '0')
	const d = String(date.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

function eachDateInRange(from: string, to: string): string[] {
	const start = parseDate(from)
	const end = parseDate(to)

	if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) {
		return []
	}

	const dates: string[] = []
	const cursor = new Date(start)

	while (cursor <= end) {
		dates.push(formatDate(cursor))
		cursor.setDate(cursor.getDate() + 1)
	}

	return dates
}

function inRange(date: string, from: string, to: string): boolean {
	return date >= from && date <= to
}

function toLessonItem(
	lesson: LessonFull,
	group: GroupFull | undefined,
	classroomId: string | null,
	classroomName: string | null,
): CalendarLessonItem {
	return {
		id: lesson.id,
		date: lesson.date,
		timeStart: lesson.timeStart,
		timeEnd: lesson.timeEnd,
		topic: lesson.topic,
		groupId: lesson.groupId,
		groupName: group?.name ?? 'Без группы',
		mentorName: group?.mentor.name ?? 'Не назначен',
		supportName: group?.support.name ?? 'Не назначен',
		classroomId,
		classroomName,
	}
}

export function buildCalendar(input: BuildCalendarInput): CalendarModel {
	const {
		mode,
		range,
		lessons,
		groups,
		classrooms = [],
		payments = [],
		advances = [],
	} = input
	const groupsById = new Map(groups.map(group => [group.id, group]))
	const classroomsById = new Map(
		classrooms.map(room => [room.id, room.name]),
	)

	const lessonsByDate = new Map<string, CalendarLessonItem[]>()
	for (const lesson of lessons) {
		if (!inRange(lesson.date, range.from, range.to)) continue
		if (!groupsById.has(lesson.groupId)) continue

		const group = groupsById.get(lesson.groupId)
		const classroomId = group?.classroomId ?? null
		const classroomName = classroomId
			? (classroomsById.get(classroomId) ?? null)
			: null
		const item = toLessonItem(lesson, group, classroomId, classroomName)
		const bucket = lessonsByDate.get(lesson.date) ?? []
		bucket.push(item)
		lessonsByDate.set(lesson.date, bucket)
	}

	const groupStartsByDate = new Map<string, CalendarGroupStart[]>()
	for (const group of groups) {
		const startDate = group.dates.start
		if (!inRange(startDate, range.from, range.to)) continue

		const item: CalendarGroupStart = {
			groupId: group.id,
			groupName: group.name,
			date: startDate,
		}
		const bucket = groupStartsByDate.get(startDate) ?? []
		bucket.push(item)
		groupStartsByDate.set(startDate, bucket)
	}

	const paymentsByDate = new Map<string, CalendarPaymentItem[]>()
	for (const payment of payments) {
		if (!inRange(payment.plannedDate, range.from, range.to)) continue

		const bucket = paymentsByDate.get(payment.plannedDate) ?? []
		bucket.push(payment)
		paymentsByDate.set(payment.plannedDate, bucket)
	}

	const advancesByDate = new Map<string, CalendarAdvanceItem[]>()
	for (const advance of advances) {
		if (!inRange(advance.issuedAt, range.from, range.to)) continue

		const bucket = advancesByDate.get(advance.issuedAt) ?? []
		bucket.push(advance)
		advancesByDate.set(advance.issuedAt, bucket)
	}

	const days: CalendarDay[] = eachDateInRange(range.from, range.to).map(date => ({
		date,
		lessons: (lessonsByDate.get(date) ?? []).sort((a, b) =>
			a.timeStart.localeCompare(b.timeStart),
		),
		groupStarts: groupStartsByDate.get(date) ?? [],
		payments: paymentsByDate.get(date) ?? [],
		advances: advancesByDate.get(date) ?? [],
	}))

	return {
		mode,
		range,
		days,
	}
}
