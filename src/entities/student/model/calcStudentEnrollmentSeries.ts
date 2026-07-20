/**
 * Серии поступления / отчисления / активных студентов по периоду.
 * Только enrolledAt и statusChangedAt — без выдуманных дат.
 */

import type { StudentFull } from './types'

export type EnrollmentPeriod = '12m' | '30d' | '7d'

export type EnrollmentSeriesPoint = {
	key: string
	label: string
	/** Поступили в бакете (enrolledAt) */
	newCount: number
	/** Отчислены в бакете (status === expelled + statusChangedAt) */
	expelledCount: number
	/** Активные на конец бакета */
	activeCount: number
}

export type EnrollmentSeriesTotals = {
	newCount: number
	expelledCount: number
	/** Активные на дату среза (конец окна) */
	activeCount: number
}

export type EnrollmentSeriesResult = {
	points: EnrollmentSeriesPoint[]
	totals: EnrollmentSeriesTotals
	previousTotals: EnrollmentSeriesTotals
}

type Bucket = {
	key: string
	label: string
	/** Конец бакета YYYY-MM-DD — для среза активных */
	endDate: string
}

function parseDay(value: string): Date {
	const [y, m, d] = value.split('-').map(Number)
	return new Date(y, m - 1, d)
}

function formatDay(date: Date): string {
	const y = date.getFullYear()
	const m = String(date.getMonth() + 1).padStart(2, '0')
	const d = String(date.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

function addDays(date: Date, delta: number): Date {
	const next = new Date(date)
	next.setDate(next.getDate() + delta)
	return next
}

function monthKey(date: Date): string {
	return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

const MONTH_SHORT = [
	'янв',
	'февр',
	'март',
	'апр',
	'май',
	'июнь',
	'июль',
	'авг',
	'сент',
	'окт',
	'нояб',
	'дек',
] as const

function monthLabel(date: Date): string {
	return MONTH_SHORT[date.getMonth()] ?? ''
}

function dayLabel(date: Date): string {
	return `${date.getDate()} ${MONTH_SHORT[date.getMonth()] ?? ''}.`
}

function lastDayOfMonth(year: number, monthIndex: number): string {
	return formatDay(new Date(year, monthIndex + 1, 0))
}

function buildBuckets(today: string, period: EnrollmentPeriod): Bucket[] {
	const anchor = parseDay(today)

	if (period === '12m') {
		const buckets: Bucket[] = []
		for (let offset = 11; offset >= 0; offset -= 1) {
			const date = new Date(anchor.getFullYear(), anchor.getMonth() - offset, 1)
			const key = monthKey(date)
			const isCurrentMonth = key === monthKey(anchor)
			buckets.push({
				key,
				label: monthLabel(date),
				endDate: isCurrentMonth
					? today
					: lastDayOfMonth(date.getFullYear(), date.getMonth()),
			})
		}
		return buckets
	}

	const days = period === '30d' ? 30 : 7
	const buckets: Bucket[] = []
	for (let offset = days - 1; offset >= 0; offset -= 1) {
		const date = addDays(anchor, -offset)
		const key = formatDay(date)
		buckets.push({
			key,
			label: dayLabel(date),
			endDate: key,
		})
	}
	return buckets
}

function previousWindow(
	today: string,
	period: EnrollmentPeriod,
): { from: string; to: string; endDate: string } {
	const anchor = parseDay(today)

	if (period === '12m') {
		const to = new Date(anchor.getFullYear(), anchor.getMonth() - 12, 0)
		const from = new Date(to.getFullYear(), to.getMonth() - 11, 1)
		return {
			from: formatDay(from),
			to: formatDay(to),
			endDate: formatDay(to),
		}
	}

	const days = period === '30d' ? 30 : 7
	const currentStart = addDays(anchor, -(days - 1))
	const to = addDays(currentStart, -1)
	const from = addDays(to, -(days - 1))
	return {
		from: formatDay(from),
		to: formatDay(to),
		endDate: formatDay(to),
	}
}

function bucketKeyForDate(date: string, period: EnrollmentPeriod): string {
	return period === '12m' ? date.slice(0, 7) : date
}

/** Студент считается активным на дату D. */
export function isStudentActiveOn(
	student: Pick<StudentFull, 'enrolledAt' | 'status' | 'statusChangedAt'>,
	date: string,
): boolean {
	if (student.enrolledAt > date) return false

	if (student.status === 'active') return true

	if (!student.statusChangedAt) return false

	return student.statusChangedAt > date
}

function countNewInRange(
	students: Pick<StudentFull, 'enrolledAt'>[],
	from: string,
	to: string,
): number {
	return students.filter(
		student => student.enrolledAt >= from && student.enrolledAt <= to,
	).length
}

function countExpelledInRange(
	students: Pick<StudentFull, 'status' | 'statusChangedAt'>[],
	from: string,
	to: string,
): number {
	return students.filter(student => {
		if (student.status !== 'expelled' || !student.statusChangedAt) return false
		return (
			student.statusChangedAt >= from && student.statusChangedAt <= to
		)
	}).length
}

function countActiveOn(
	students: Pick<StudentFull, 'enrolledAt' | 'status' | 'statusChangedAt'>[],
	date: string,
): number {
	return students.filter(student => isStudentActiveOn(student, date)).length
}

export function calcStudentEnrollmentSeries(
	students: Pick<
		StudentFull,
		'enrolledAt' | 'status' | 'statusChangedAt'
	>[],
	period: EnrollmentPeriod,
	today: string,
): EnrollmentSeriesResult {
	const buckets = buildBuckets(today, period)
	const index = new Map(buckets.map((bucket, i) => [bucket.key, i]))

	const points: EnrollmentSeriesPoint[] = buckets.map(bucket => ({
		key: bucket.key,
		label: bucket.label,
		newCount: 0,
		expelledCount: 0,
		activeCount: 0,
	}))

	for (const student of students) {
		const newKey = bucketKeyForDate(student.enrolledAt, period)
		const newIndex = index.get(newKey)
		if (newIndex !== undefined) {
			const point = points[newIndex]
			if (point) point.newCount += 1
		}

		if (student.status === 'expelled' && student.statusChangedAt) {
			const leftKey = bucketKeyForDate(student.statusChangedAt, period)
			const leftIndex = index.get(leftKey)
			if (leftIndex !== undefined) {
				const point = points[leftIndex]
				if (point) point.expelledCount += 1
			}
		}
	}

	for (let i = 0; i < points.length; i += 1) {
		const bucket = buckets[i]
		const point = points[i]
		if (!bucket || !point) continue
		point.activeCount = countActiveOn(students, bucket.endDate)
	}

	const windowFrom = buckets[0]?.key
		? period === '12m'
			? `${buckets[0].key}-01`
			: buckets[0].key
		: today
	const windowTo = today

	const totals: EnrollmentSeriesTotals = {
		newCount: countNewInRange(students, windowFrom, windowTo),
		expelledCount: countExpelledInRange(students, windowFrom, windowTo),
		activeCount: countActiveOn(students, today),
	}

	const prev = previousWindow(today, period)
	const previousTotals: EnrollmentSeriesTotals = {
		newCount: countNewInRange(students, prev.from, prev.to),
		expelledCount: countExpelledInRange(students, prev.from, prev.to),
		activeCount: countActiveOn(students, prev.endDate),
	}

	return {
		points,
		totals,
		previousTotals,
	}
}
