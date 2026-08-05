/**
 * Конфликты расписания группы.
 * Урок по умолчанию 1.5 часа: «17:00» → «17:00-18:30».
 * Пересечение по дням недели + пересечение интервалов [от, до).
 */

import type { GroupFull, GroupSchedule } from './types'

/** Длительность урока по умолчанию, минуты. */
export const DEFAULT_LESSON_DURATION_MINUTES = 90

export type ScheduleConflictInput = {
	classroomId: string | null
	mentorId: string
	supportId: string
	schedule: GroupSchedule
	excludeGroupId?: string
	/** Своп: обе группы освобождаются одновременно, не только excludeGroupId. */
	excludeGroupIds?: string[]
}

export type ScheduleConflict = {
	type: 'classroom' | 'mentor' | 'support'
	groupId: string
	groupName: string
	/** Интервал существующей группы, для текста */
	busyTime: string
	/** Аудитория конфликтующей группы (если назначена) */
	classroomId: string | null
	/** Дни недели конфликтующей группы */
	days: string[]
}

export type GroupCreateBlocker =
	| { type: 'name'; message: string }
	| {
			type: 'classroom' | 'mentor' | 'support'
			message: string
			groupId: string
			groupName: string
	  }

function toMinutes(hhmm: string): number | null {
	const match = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim())
	if (!match) return null
	const hours = Number(match[1])
	const minutes = Number(match[2])
	if (
		!Number.isFinite(hours) ||
		!Number.isFinite(minutes) ||
		hours < 0 ||
		hours > 23 ||
		minutes < 0 ||
		minutes > 59
	) {
		return null
	}
	return hours * 60 + minutes
}

function fromMinutes(total: number): string {
	const normalized = ((total % (24 * 60)) + 24 * 60) % (24 * 60)
	const hours = Math.floor(normalized / 60)
	const minutes = normalized % 60
	return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
}

/**
 * Парсит «18:00-19:30» или «18:00».
 * Если конца нет — добавляет DEFAULT_LESSON_DURATION_MINUTES.
 */
export function parseScheduleRange(
	time: string,
): { start: number; end: number } | null {
	const trimmed = time.trim()
	if (!trimmed || trimmed.includes('—')) return null

	const rangeMatch = /^(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})$/.exec(trimmed)
	if (rangeMatch) {
		const start = toMinutes(rangeMatch[1])
		const end = toMinutes(rangeMatch[2])
		if (start === null || end === null || end <= start) return null
		return { start, end }
	}

	const start = toMinutes(trimmed.slice(0, 5))
	if (start === null) return null
	return {
		start,
		end: start + DEFAULT_LESSON_DURATION_MINUTES,
	}
}

/** «18:00» → «18:00-19:30» для хранения в группе. */
export function formatLessonTimeRange(startTime: string): string {
	const range = parseScheduleRange(startTime)
	if (!range) return startTime.trim()
	return `${fromMinutes(range.start)}-${fromMinutes(range.end)}`
}

function rangesOverlap(
	a: { start: number; end: number },
	b: { start: number; end: number },
): boolean {
	return a.start < b.end && b.start < a.end
}

function schedulesOverlap(a: GroupSchedule, b: GroupSchedule): boolean {
	const rangeA = parseScheduleRange(a.time)
	const rangeB = parseScheduleRange(b.time)
	if (!rangeA || !rangeB) return false
	if (!rangesOverlap(rangeA, rangeB)) return false
	return a.days.some(day => b.days.includes(day))
}

function activeGroups(
	groups: GroupFull[],
	excludeGroupId?: string,
	excludeGroupIds?: string[],
): GroupFull[] {
	const excluded = new Set(excludeGroupIds)
	if (excludeGroupId) excluded.add(excludeGroupId)

	return groups.filter(group => {
		if (excluded.has(group.id)) return false
		return group.status === 'active' || group.status === 'planned'
	})
}

/** Все конфликты (не только первый). */
export function collectScheduleConflicts(
	groups: GroupFull[],
	input: ScheduleConflictInput,
): ScheduleConflict[] {
	const conflicts: ScheduleConflict[] = []
	const candidates = activeGroups(
		groups,
		input.excludeGroupId,
		input.excludeGroupIds,
	)

	for (const group of candidates) {
		if (!schedulesOverlap(group.schedule, input.schedule)) continue

		const base = {
			groupId: group.id,
			groupName: group.name,
			busyTime: group.schedule.time,
			classroomId: group.classroomId,
			days: [...group.schedule.days],
		}

		if (
			input.classroomId &&
			group.classroomId &&
			group.classroomId === input.classroomId
		) {
			conflicts.push({
				type: 'classroom',
				...base,
			})
		}

		if (
			input.mentorId &&
			input.mentorId !== 'unassigned' &&
			group.mentor.id === input.mentorId
		) {
			conflicts.push({
				type: 'mentor',
				...base,
			})
		}

		if (
			input.supportId &&
			input.supportId !== 'unassigned' &&
			group.support.id === input.supportId
		) {
			conflicts.push({
				type: 'support',
				...base,
			})
		}
	}

	return conflicts
}

/** Первый конфликт — для простой проверки. */
export function checkScheduleConflict(
	groups: GroupFull[],
	input: ScheduleConflictInput,
): ScheduleConflict | null {
	return collectScheduleConflicts(groups, input)[0] ?? null
}

const WEEKDAY_SHORT: Record<string, string> = {
	mon: 'Пн',
	tue: 'Вт',
	wed: 'Ср',
	thu: 'Чт',
	fri: 'Пт',
	sat: 'Сб',
	sun: 'Вс',
}

function formatConflictDays(days: string[]): string {
	return days.map(day => WEEKDAY_SHORT[day] ?? day).join(', ')
}

export function formatScheduleConflictDays(days: string[]): string {
	return formatConflictDays(days)
}

export function formatScheduleConflictTitle(
	type: ScheduleConflict['type'],
): string {
	if (type === 'classroom') return 'Аудитория занята'
	if (type === 'mentor') return 'Ментор уже ведёт урок'
	return 'Саппорт уже занят'
}

export function formatScheduleConflict(
	conflict: ScheduleConflict,
	options?: { classroomName?: string | null },
): string {
	const days = formatConflictDays(conflict.days)
	const room = options?.classroomName?.trim()
	const roomPart = room ? `, ${room}` : ''
	const title = formatScheduleConflictTitle(conflict.type)

	if (conflict.type === 'classroom') {
		return `${title}: группа «${conflict.groupName}», ${conflict.busyTime}, ${days}`
	}
	if (conflict.type === 'mentor') {
		return `${title} в группе «${conflict.groupName}», ${conflict.busyTime}${roomPart}, ${days}`
	}
	return `${title} в группе «${conflict.groupName}», ${conflict.busyTime}${roomPart}, ${days}`
}

export function isGroupNameTaken(
	groups: GroupFull[],
	name: string,
	excludeGroupId?: string,
): boolean {
	const normalized = name.trim().toLowerCase()
	if (!normalized) return false
	return groups.some(group => {
		if (excludeGroupId && group.id === excludeGroupId) return false
		return group.name.trim().toLowerCase() === normalized
	})
}

/**
 * Блокеры создания/сохранения группы.
 * Имя проверяется всегда при непустом значении;
 * расписание — когда дни и время заданы.
 */
export function collectGroupCreateBlockers(input: {
	groups: GroupFull[]
	name: string
	classroomId: string | null
	mentorId: string
	supportId: string
	schedule: GroupSchedule
	excludeGroupId?: string
}): GroupCreateBlocker[] {
	const blockers: GroupCreateBlocker[] = []

	if (input.name.trim() && isGroupNameTaken(input.groups, input.name, input.excludeGroupId)) {
		blockers.push({
			type: 'name',
			message: 'Группа с таким названием уже есть',
		})
	}

	if (input.schedule.days.length === 0 || !input.schedule.time.trim()) {
		return blockers
	}

	const conflicts = collectScheduleConflicts(input.groups, {
		classroomId: input.classroomId,
		mentorId: input.mentorId,
		supportId: input.supportId,
		schedule: input.schedule,
		excludeGroupId: input.excludeGroupId,
	})

	for (const conflict of conflicts) {
		blockers.push({
			type: conflict.type,
			groupId: conflict.groupId,
			groupName: conflict.groupName,
			message: formatScheduleConflict(conflict),
		})
	}

	return blockers
}

export type BusyResourceSlot = {
	type: 'classroom' | 'mentor' | 'support'
	groupId: string
	groupName: string
	busyTime: string
}

export type BlockedLessonStartsInput = {
	groups: GroupFull[]
	days: string[]
	classroomId: string | null
	mentorId: string
	supportId: string
	excludeGroupId?: string
	minHour?: number
	maxHour?: number
	minuteStep?: number
}

export type BlockedLessonStarts = {
	/** Старт «HH:MM» → все конфликты на этот старт. */
	byStart: Map<string, ScheduleConflict[]>
	/** Час «HH» недоступен, если заняты все минуты этого часа. */
	disabledHours: Set<string>
	/** Занятые минуты «MM» для выбранного часа. */
	disabledMinutesForHour: (hour: string) => Set<string>
}

function buildMinuteOptions(step: number): string[] {
	const minutes: string[] = []
	for (let minute = 0; minute < 60; minute += step) {
		minutes.push(String(minute).padStart(2, '0'))
	}
	return minutes
}

function resourceTypeLabel(type: BusyResourceSlot['type']): string {
	if (type === 'classroom') return 'аудитория'
	if (type === 'mentor') return 'ментор'
	return 'саппорт'
}

export function formatBusyResourceSlot(slot: BusyResourceSlot): string {
	return `${slot.busyTime} · ${formatBusyResourceSlotDetail(slot)}`
}

export function formatBusyResourceSlotDetail(slot: BusyResourceSlot): string {
	return `${resourceTypeLabel(slot.type)} · «${slot.groupName}»`
}

/**
 * Чужие уроки, которые делят дни и аудиторию/ментора/саппорта.
 * Это то, что видно пользователю как «уже стоит» — без привязки к кандидату старта.
 */
export function collectBusyResourceSlots(input: {
	groups: GroupFull[]
	days: string[]
	classroomId: string | null
	mentorId: string
	supportId: string
	excludeGroupId?: string
}): BusyResourceSlot[] {
	if (input.days.length === 0) return []

	const hasResource =
		Boolean(input.classroomId) ||
		(Boolean(input.mentorId) && input.mentorId !== 'unassigned') ||
		(Boolean(input.supportId) && input.supportId !== 'unassigned')
	if (!hasResource) return []

	const slots: BusyResourceSlot[] = []
	const seen = new Set<string>()

	for (const group of activeGroups(input.groups, input.excludeGroupId)) {
		const sharesDay = group.schedule.days.some(day => input.days.includes(day))
		if (!sharesDay) continue

		const push = (type: BusyResourceSlot['type']) => {
			const key = `${type}:${group.id}:${group.schedule.time}`
			if (seen.has(key)) return
			seen.add(key)
			slots.push({
				type,
				groupId: group.id,
				groupName: group.name,
				busyTime: group.schedule.time,
			})
		}

		if (
			input.classroomId &&
			group.classroomId &&
			group.classroomId === input.classroomId
		) {
			push('classroom')
		}
		if (
			input.mentorId &&
			input.mentorId !== 'unassigned' &&
			group.mentor.id === input.mentorId
		) {
			push('mentor')
		}
		if (
			input.supportId &&
			input.supportId !== 'unassigned' &&
			group.support.id === input.supportId
		) {
			push('support')
		}
	}

	return slots.sort((a, b) => {
		const rangeA = parseScheduleRange(a.busyTime)
		const rangeB = parseScheduleRange(b.busyTime)
		return (rangeA?.start ?? 0) - (rangeB?.start ?? 0)
	})
}

/**
 * Какие старты урока (1.5 ч) конфликтуют при текущих днях и ресурсах.
 * Пусто, пока нет дней или нет ни аудитории/ментора/саппорта —
 * иначе нельзя пометить свободное время как занятое.
 */
export function collectBlockedLessonStarts(
	input: BlockedLessonStartsInput,
): BlockedLessonStarts {
	const empty: BlockedLessonStarts = {
		byStart: new Map(),
		disabledHours: new Set(),
		disabledMinutesForHour: () => new Set(),
	}

	const days = input.days
	if (days.length === 0) return empty

	const hasResource =
		Boolean(input.classroomId) ||
		(Boolean(input.mentorId) && input.mentorId !== 'unassigned') ||
		(Boolean(input.supportId) && input.supportId !== 'unassigned')
	if (!hasResource) return empty

	const minHour = Math.max(0, Math.min(23, input.minHour ?? 0))
	const maxHour = Math.max(minHour, Math.min(23, input.maxHour ?? 23))
	const minuteStep = input.minuteStep && input.minuteStep > 0 ? input.minuteStep : 15
	const minuteOptions = buildMinuteOptions(minuteStep)

	const byStart = new Map<string, ScheduleConflict[]>()

	for (let hour = minHour; hour <= maxHour; hour += 1) {
		const hourLabel = String(hour).padStart(2, '0')
		for (const minute of minuteOptions) {
			const start = `${hourLabel}:${minute}`
			const conflicts = collectScheduleConflicts(input.groups, {
				classroomId: input.classroomId,
				mentorId: input.mentorId,
				supportId: input.supportId,
				excludeGroupId: input.excludeGroupId,
				schedule: {
					days,
					time: formatLessonTimeRange(start),
				},
			})
			if (conflicts.length > 0) {
				byStart.set(start, conflicts)
			}
		}
	}

	const disabledHours = new Set<string>()
	for (let hour = minHour; hour <= maxHour; hour += 1) {
		const hourLabel = String(hour).padStart(2, '0')
		const allBusy = minuteOptions.every(minute =>
			byStart.has(`${hourLabel}:${minute}`),
		)
		if (allBusy) disabledHours.add(hourLabel)
	}

	return {
		byStart,
		disabledHours,
		disabledMinutesForHour: (hour: string) => {
			const disabled = new Set<string>()
			for (const minute of minuteOptions) {
				if (byStart.has(`${hour}:${minute}`)) disabled.add(minute)
			}
			return disabled
		},
	}
}
