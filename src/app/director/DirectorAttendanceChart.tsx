'use client'

/**
 * Посещаемость школы: mix-line-bar (были / пропуски + %).
 * Только уроки с проставленной attendance; без выдуманных рядов.
 */

import { Chart } from '@/shared/ui/Chart'
import { CheckboxGroup } from '@/shared/ui/Checkbox'
import type { EChartsOption } from 'echarts'
import { useState } from 'react'
import styles from './page.module.scss'

export type AttendanceLessonPoint = {
	date: string
	groupId: string
	present: number
	absent: number
}

export type AttendanceGroupOption = {
	id: string
	name: string
}

type PeriodKey = '12m' | '30d' | '7d'

type Bucket = {
	key: string
	label: string
	present: number
	absent: number
}

type DirectorAttendanceChartProps = {
	today: string
	lessons: AttendanceLessonPoint[]
	groups: AttendanceGroupOption[]
}

const PERIODS: Array<{ key: PeriodKey; label: string }> = [
	{ key: '12m', label: '12 месяцев' },
	{ key: '30d', label: '30 дней' },
	{ key: '7d', label: '7 дней' },
]

const SERIES_ITEMS = [
	{ id: 'present', label: 'Были', color: '#2B69F3' },
	{ id: 'absent', label: 'Пропуски', color: '#98A2B3' },
	{ id: 'rate', label: 'Посещаемость %', color: '#F79009' },
] as const

type SeriesKey = (typeof SERIES_ITEMS)[number]['id']

const COLOR = {
	present: '#2B69F3',
	absent: '#98A2B3',
	line: '#F79009',
	axis: '#98A2B3',
	grid: '#F2F4F7',
} as const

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

function addDays(date: Date, delta: number): Date {
	const next = new Date(date)
	next.setDate(next.getDate() + delta)
	return next
}

function buildBuckets(today: string, period: PeriodKey): Bucket[] {
	const anchor = parseDay(today)

	if (period === '12m') {
		const buckets: Bucket[] = []
		for (let offset = 11; offset >= 0; offset -= 1) {
			const date = new Date(anchor.getFullYear(), anchor.getMonth() - offset, 1)
			buckets.push({
				key: monthKey(date),
				label: monthLabel(date),
				present: 0,
				absent: 0,
			})
		}
		return buckets
	}

	const days = period === '30d' ? 30 : 7
	const buckets: Bucket[] = []
	for (let offset = days - 1; offset >= 0; offset -= 1) {
		const date = addDays(anchor, -offset)
		buckets.push({
			key: formatDay(date),
			label: dayLabel(date),
			present: 0,
			absent: 0,
		})
	}
	return buckets
}

function previousRange(
	today: string,
	period: PeriodKey,
): { from: string; to: string } {
	const anchor = parseDay(today)

	if (period === '12m') {
		const to = new Date(anchor.getFullYear(), anchor.getMonth() - 12, 0)
		const from = new Date(to.getFullYear(), to.getMonth() - 11, 1)
		return { from: formatDay(from), to: formatDay(to) }
	}

	const days = period === '30d' ? 30 : 7
	const currentStart = addDays(anchor, -(days - 1))
	const to = addDays(currentStart, -1)
	const from = addDays(to, -(days - 1))
	return { from: formatDay(from), to: formatDay(to) }
}

function bucketKeyForLesson(date: string, period: PeriodKey): string {
	return period === '12m' ? date.slice(0, 7) : date
}

function rate(present: number, absent: number): number | null {
	const total = present + absent
	if (total === 0) return null
	return Math.round((present / total) * 1000) / 10
}

export function DirectorAttendanceChart({
	today,
	lessons,
	groups,
}: DirectorAttendanceChartProps) {
	const [period, setPeriod] = useState<PeriodKey>('12m')
	const [groupId, setGroupId] = useState<string>('all')
	const [visible, setVisible] = useState<Record<SeriesKey, boolean>>({
		present: true,
		absent: true,
		rate: true,
	})

	const filteredLessons =
		groupId === 'all'
			? lessons
			: lessons.filter(lesson => lesson.groupId === groupId)

	const buckets = buildBuckets(today, period)
	const bucketIndex = new Map(buckets.map((bucket, i) => [bucket.key, i]))

	for (const lesson of filteredLessons) {
		const key = bucketKeyForLesson(lesson.date, period)
		const index = bucketIndex.get(key)
		if (index === undefined) continue
		const bucket = buckets[index]
		if (!bucket) continue
		bucket.present += lesson.present
		bucket.absent += lesson.absent
	}

	const presentTotal = buckets.reduce((sum, bucket) => sum + bucket.present, 0)
	const absentTotal = buckets.reduce((sum, bucket) => sum + bucket.absent, 0)
	const currentRate = rate(presentTotal, absentTotal)

	const prev = previousRange(today, period)
	let prevPresent = 0
	let prevAbsent = 0
	for (const lesson of filteredLessons) {
		if (lesson.date < prev.from || lesson.date > prev.to) continue
		prevPresent += lesson.present
		prevAbsent += lesson.absent
	}
	const previousRate = rate(prevPresent, prevAbsent)
	const deltaPct =
		currentRate !== null && previousRate !== null
			? Math.round((currentRate - previousRate) * 10) / 10
			: null

	const periodCompareLabel =
		period === '12m'
			? 'к прошлым 12 мес'
			: period === '30d'
				? 'к предыдущим 30 дням'
				: 'к предыдущим 7 дням'

	/**
	 * Для дней без уроков бакет = 0/0 — линии нет ('-').
	 * % = present / (present + absent) · 100 — правая ось 0–100, не шкала слева.
	 */
	const percentSeries = buckets.map(bucket => {
		const value = rate(bucket.present, bucket.absent)
		return value === null ? '-' : value
	})

	const option: EChartsOption = {
		color: [COLOR.present, COLOR.absent, COLOR.line],
		tooltip: {
			trigger: 'axis',
			axisPointer: { type: 'cross', crossStyle: { color: '#999' } },
			formatter: (params: unknown) => {
				const items = Array.isArray(params) ? params : [params]
				const head = items[0] as { axisValueLabel?: string; dataIndex?: number }
				const index = head.dataIndex ?? 0
				const bucket = buckets[index]
				if (!bucket) return ''

				const lines = [`<strong>${head.axisValueLabel ?? bucket.label}</strong>`]
				if (visible.present) lines.push(`Были: ${bucket.present}`)
				if (visible.absent) lines.push(`Пропуски: ${bucket.absent}`)
				if (visible.rate) {
					const pct = rate(bucket.present, bucket.absent)
					lines.push(
						pct === null
							? 'Посещаемость %: нет данных'
							: `Посещаемость %: ${pct}%`,
					)
				}
				return lines.join('<br/>')
			},
		},
		legend: {
			show: false,
			selected: {
				Были: visible.present,
				Пропуски: visible.absent,
				'Посещаемость %': visible.rate,
			},
		},
		grid: { left: 12, right: 48, top: 16, bottom: 8, containLabel: true },
		xAxis: [
			{
				type: 'category',
				data: buckets.map(bucket => bucket.label),
				axisPointer: { type: 'shadow' },
				axisTick: { show: false },
				axisLine: { show: false },
				axisLabel: {
					color: COLOR.axis,
					fontSize: 12,
					fontWeight: 500,
					hideOverlap: true,
				},
			},
		],
		yAxis: [
			{
				type: 'value',
				name: 'Студентов',
				min: 0,
				splitLine: { lineStyle: { color: COLOR.grid } },
				axisLabel: { color: COLOR.axis, fontSize: 12 },
				nameTextStyle: {
					color: COLOR.axis,
					fontSize: 12,
					padding: [0, 0, 0, 8],
				},
			},
			{
				type: 'value',
				name: 'Посещаемость %',
				min: 0,
				max: 100,
				interval: 20,
				alignTicks: false,
				show: visible.rate,
				splitLine: { show: false },
				axisLabel: {
					color: COLOR.line,
					fontSize: 12,
					fontWeight: 600,
					formatter: '{value}%',
				},
				axisLine: { show: true, lineStyle: { color: COLOR.line } },
				axisTick: { show: true, lineStyle: { color: COLOR.line } },
				nameTextStyle: {
					color: COLOR.line,
					fontSize: 12,
					fontWeight: 600,
				},
			},
		],
		series: [
			visible.present
				? {
						name: 'Были',
						type: 'bar' as const,
						data: buckets.map(bucket => bucket.present),
						barMaxWidth: 18,
						itemStyle: {
							color: COLOR.present,
							borderRadius: [4, 4, 0, 0],
						},
					}
				: null,
			visible.absent
				? {
						name: 'Пропуски',
						type: 'bar' as const,
						data: buckets.map(bucket => bucket.absent),
						barMaxWidth: 18,
						itemStyle: {
							color: COLOR.absent,
							borderRadius: [4, 4, 0, 0],
						},
					}
				: null,
			visible.rate
				? {
						name: 'Посещаемость %',
						type: 'line' as const,
						yAxisIndex: 1,
						data: percentSeries,
						smooth: false,
						symbol: 'circle',
						symbolSize: 8,
						lineStyle: {
							width: 2.5,
							type: 'dashed' as const,
							color: COLOR.line,
						},
						itemStyle: { color: COLOR.line },
						connectNulls: false,
					}
				: null,
		].filter((series): series is NonNullable<typeof series> => series !== null),
	}

	const hasAnyMarks = presentTotal + absentTotal > 0

	return (
		<section className={styles.attendanceSection}>
			<header className={styles.attendanceHead}>
				<h2 className={styles.sectionTitle}>Посещаемость</h2>

				<div className={styles.periodTabs} role='tablist' aria-label='Период'>
					{PERIODS.map(item => (
						<button
							key={item.key}
							type='button'
							role='tab'
							aria-selected={period === item.key}
							className={[
								styles.periodTab,
								period === item.key ? styles.periodTabActive : '',
							]
								.filter(Boolean)
								.join(' ')}
							onClick={() => setPeriod(item.key)}
						>
							{item.label}
						</button>
					))}
				</div>
			</header>

			{currentRate !== null ? (
				<div className={styles.attendanceStats}>
					<div className={styles.attendanceStat}>
						<span className={styles.attendanceStatTitle}>Посещаемость</span>
						<span className={styles.attendanceStatValue}>{currentRate}%</span>
						{deltaPct !== null ? (
							<span
								className={[
									styles.attendanceStatCompare,
									deltaPct > 0
										? styles.deltaUp
										: deltaPct < 0
											? styles.deltaDown
											: styles.deltaNeutral,
								].join(' ')}
							>
								{deltaPct > 0 ? '↗' : deltaPct < 0 ? '↘' : '→'}{' '}
								{Math.abs(deltaPct)}% {periodCompareLabel}
							</span>
						) : null}
					</div>
					<div className={styles.attendanceStat}>
						<span className={styles.attendanceStatTitle}>Были</span>
						<span className={styles.attendanceStatValue}>{presentTotal}</span>
					</div>
					<div className={styles.attendanceStat}>
						<span className={styles.attendanceStatTitle}>Пропуски</span>
						<span className={styles.attendanceStatValue}>{absentTotal}</span>
					</div>
				</div>
			) : (
				<p className={styles.attendanceMeta}>Нет данных за период</p>
			)}

			<CheckboxGroup
				aria-label='Серии'
				items={[...SERIES_ITEMS]}
				checked={visible}
				onCheckedChange={(id, next) =>
					setVisible(current => ({ ...current, [id]: next }))
				}
			/>

			{hasAnyMarks ? (
				<Chart
					key={`${visible.present}-${visible.absent}-${visible.rate}`}
					option={option}
					height={320}
				/>
			) : (
				<p className={styles.empty}>Нет данных за выбранный период</p>
			)}

			<div className={styles.groupTabs} role='tablist' aria-label='Группа'>
				<button
					type='button'
					role='tab'
					aria-selected={groupId === 'all'}
					className={[
						styles.groupTab,
						groupId === 'all' ? styles.groupTabActive : '',
					]
						.filter(Boolean)
						.join(' ')}
					onClick={() => setGroupId('all')}
				>
					Вся школа
				</button>
				{groups.map(group => (
					<button
						key={group.id}
						type='button'
						role='tab'
						aria-selected={groupId === group.id}
						className={[
							styles.groupTab,
							groupId === group.id ? styles.groupTabActive : '',
						]
							.filter(Boolean)
							.join(' ')}
						onClick={() => setGroupId(group.id)}
					>
						{group.name}
					</button>
				))}
			</div>
		</section>
	)
}
