/**
 * Недельные ряды для витринной статистики (уроки → посещаемость / формат).
 */

import type { LessonFull } from '@/entities/lesson'

export type ShowcaseBarPoint = {
	label: string
	value: number
}

export type ShowcaseLinePoint = {
	label: string
	online: number
	offline: number
}

const WEEKDAY_RU = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'] as const

function formatShortDate(isoDate: string): string {
	const [, m, d] = isoDate.split('-')
	if (!m || !d) return isoDate
	return `${Number(d)}.${m}`
}

function weekdayLabel(isoDate: string): string {
	const date = new Date(`${isoDate}T12:00:00`)
	if (Number.isNaN(date.getTime())) return isoDate
	return WEEKDAY_RU[date.getDay()] ?? isoDate
}

function presentRate(lesson: LessonFull): number {
	if (lesson.attendance.length === 0) return 0
	const present = lesson.attendance.filter(row => row.status === 'present').length
	return Math.round((present / lesson.attendance.length) * 100)
}

function modeCounts(lesson: LessonFull): { online: number; offline: number } {
	let online = 0
	let offline = 0
	for (const row of lesson.attendance) {
		if (row.status !== 'present') continue
		if (row.mode === 'online') online += 1
		else offline += 1
	}
	return { online, offline }
}

/** Последние до 7 дат с уроками → средняя явка % */
export function buildShowcaseAttendanceBars(
	lessons: LessonFull[],
): ShowcaseBarPoint[] {
	const byDate = new Map<string, number[]>()
	for (const lesson of lessons) {
		const list = byDate.get(lesson.date) ?? []
		list.push(presentRate(lesson))
		byDate.set(lesson.date, list)
	}

	const dates = [...byDate.keys()].sort()
	const last = dates.slice(-7)
	if (last.length === 0) {
		return ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map(label => ({
			label,
			value: 0,
		}))
	}

	return last.map(date => {
		const rates = byDate.get(date) ?? [0]
		const avg = Math.round(rates.reduce((a, b) => a + b, 0) / rates.length)
		return { label: weekdayLabel(date), value: avg }
	})
}

/** Последние до 7 дат → присутствие online / offline */
export function buildShowcaseModeLines(
	lessons: LessonFull[],
): ShowcaseLinePoint[] {
	const byDate = new Map<string, { online: number; offline: number }>()
	for (const lesson of lessons) {
		const prev = byDate.get(lesson.date) ?? { online: 0, offline: 0 }
		const next = modeCounts(lesson)
		byDate.set(lesson.date, {
			online: prev.online + next.online,
			offline: prev.offline + next.offline,
		})
	}

	const dates = [...byDate.keys()].sort()
	const last = dates.slice(-7)
	if (last.length === 0) {
		return Array.from({ length: 7 }, (_, i) => ({
			label: `День ${i + 1}`,
			online: 0,
			offline: 0,
		}))
	}

	return last.map(date => {
		const counts = byDate.get(date) ?? { online: 0, offline: 0 }
		return {
			label: formatShortDate(date),
			online: counts.online,
			offline: counts.offline,
		}
	})
}

/** Рост второй половины ряда к первой, % */
export function calcSeriesTrend(values: number[]): number {
	if (values.length < 2) return 0
	const mid = Math.floor(values.length / 2)
	const first = values.slice(0, mid)
	const second = values.slice(mid)
	const avg = (list: number[]) =>
		list.length === 0 ? 0 : list.reduce((a, b) => a + b, 0) / list.length
	const a = avg(first)
	const b = avg(second)
	if (a === 0) return b === 0 ? 0 : 100
	return Math.round(((b - a) / a) * 1000) / 10
}
