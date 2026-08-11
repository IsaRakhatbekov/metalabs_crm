'use client'

/** Графики обзора саппорта: список риска, ДЗ, календарь, прогресс по группам. */

import { useState } from 'react'
import { Chart } from '@/shared/ui/Chart'
import { AttentionOverview, type AttentionItem } from '@/entities/student'
import { CHART_COLORS } from '@/shared/lib/theme/chartColors'
import { useTheme } from '@/shared/lib/theme/useTheme'
import { CheckboxGroup } from '@/shared/ui/Checkbox'
import { AttentionIcon } from '@/shared/ui/icons'
import type { EChartsOption } from 'echarts'
import styles from './page.module.scss'

export type GroupProgressChart = {
	id: string
	name: string
	studentCount: number
	labels: string[]
	attendance: number[]
	homework: number[]
	avgAttendance: number
	avgHomework: number
}

type SupportOverviewChartsProps = {
	avgCourseProgress: number
	attentionOverview: AttentionItem[]
	phoneByStudentId: Record<string, string>
	missedHomework: number
	returnedHomework: number
	okHomework: number
	homeworkTotal: number
	lessonDates: string[]
	today: string
	courseStart: string
	courseEnd: string
	conductedCount: number
	plannedCount: number
	groupCharts: GroupProgressChart[]
}

function formatRuDate(value: string): string {
	const [year, month, day] = value.split('-')
	if (!year || !month || !day) return value
	return `${day}.${month}.${year}`
}

type GroupSeriesVisible = { attendance: boolean; homework: boolean }

const GROUP_SERIES_ITEMS = [
	{ id: 'attendance', label: 'Посещаемость', color: '#7c4dff' },
	{ id: 'homework', label: 'Сдача ДЗ', color: '#56c2ff' },
] as const

function buildGroupAreaOption(
	group: GroupProgressChart,
	visible: GroupSeriesVisible,
): EChartsOption {
	return {
		tooltip: {
			trigger: 'axis',
			axisPointer: { type: 'cross', label: { backgroundColor: '#6a7985' } },
			valueFormatter: value => `${value}%`,
		},
		grid: { left: 42, right: 18, top: 16, bottom: 28, containLabel: false },
		xAxis: [
			{
				type: 'category',
				boundaryGap: false,
				data: group.labels,
				axisLabel: { color: '#9ca3af', fontSize: 11 },
				axisLine: { lineStyle: { color: '#e8eaf0' } },
			},
		],
		yAxis: [
			{
				type: 'value',
				min: 0,
				max: 100,
				axisLabel: { color: '#9ca3af', formatter: '{value}%' },
				splitLine: { lineStyle: { color: '#f3f4f8' } },
			},
		],
		series: [
			visible.attendance
				? {
						name: 'Посещаемость',
						type: 'line' as const,
						smooth: true,
						lineStyle: { width: 2, color: '#7c4dff' },
						itemStyle: { color: '#7c4dff' },
						showSymbol: false,
						areaStyle: { opacity: 0.35 },
						emphasis: { focus: 'series' as const },
						data: group.attendance,
					}
				: null,
			visible.homework
				? {
						name: 'Сдача ДЗ',
						type: 'line' as const,
						smooth: true,
						lineStyle: { width: 2, color: '#56c2ff' },
						itemStyle: { color: '#56c2ff' },
						showSymbol: false,
						areaStyle: { opacity: 0.35 },
						emphasis: { focus: 'series' as const },
						data: group.homework,
					}
				: null,
		].filter((series): series is NonNullable<typeof series> => series !== null),
	}
}

export function SupportOverviewCharts({
	avgCourseProgress,
	attentionOverview,
	phoneByStudentId,
	missedHomework,
	returnedHomework,
	okHomework,
	homeworkTotal,
	lessonDates,
	today,
	courseStart,
	courseEnd,
	conductedCount,
	plannedCount,
	groupCharts,
}: SupportOverviewChartsProps) {
	const theme = useTheme()
	const c = CHART_COLORS[theme]

	const lowestAttendanceGroup = [...groupCharts].sort(
		(a, b) => a.avgAttendance - b.avgAttendance,
	)[0]

	const [groupSeriesVisible, setGroupSeriesVisible] = useState<GroupSeriesVisible>({
		attendance: true,
		homework: true,
	})

	const [homeworkVisible, setHomeworkVisible] = useState({
		missed: true,
		returned: true,
		ok: true,
	})

	const HOMEWORK_ITEMS = [
		{ id: 'missed', label: 'Пропущено', color: '#ef4444', value: missedHomework },
		{ id: 'returned', label: 'Возвращено', color: '#f59e0b', value: returnedHomework },
		{ id: 'ok', label: 'В порядке', color: '#7c4dff', value: okHomework },
	] as const

	/** Отвечает: «В какой группе хуже ходят на занятия?» */
	const groupAttendanceOption: EChartsOption = {
		grid: { left: 16, right: 28, top: 24, bottom: 36, containLabel: true },
		tooltip: {
			trigger: 'axis',
			axisPointer: { type: 'shadow' },
			valueFormatter: value => `${value}%`,
		},
		xAxis: {
			type: 'category',
			data: groupCharts.map(group => group.name),
			axisLabel: {
				color: '#6b7280',
				fontSize: 11,
				fontWeight: 600,
				interval: 0,
				rotate: groupCharts.length > 3 ? 18 : 0,
			},
			axisLine: { lineStyle: { color: '#e8eaf0' } },
			axisTick: { alignWithLabel: true },
		},
		yAxis: {
			type: 'value',
			min: 0,
			max: 100,
			axisLabel: { color: '#9ca3af', formatter: '{value}%' },
			splitLine: { lineStyle: { color: '#f3f4f8' } },
		},
		series: [
			{
				type: 'bar',
				barWidth: '48%',
				barMaxWidth: 64,
				data: groupCharts.map(group => ({
					value: group.avgAttendance,
					itemStyle: {
						color:
							group.avgAttendance < 80
								? '#ef4444'
								: group.avgAttendance < 90
									? '#f59e0b'
									: '#7c4dff',
						borderRadius: [10, 10, 0, 0],
					},
				})),
				label: {
					show: true,
					position: 'top',
					formatter: '{c}%',
					color: '#1a1d26',
					fontWeight: 700,
					fontSize: 12,
				},
				markLine: {
					symbol: 'none',
					silent: true,
					label: {
						formatter: 'норма 80%',
						color: '#9ca3af',
						fontSize: 11,
					},
					lineStyle: { color: '#d1d5db', type: 'dashed', width: 1.5 },
					data: [{ yAxis: 80 }],
				},
			},
		],
	}

	const [calendarVisible, setCalendarVisible] = useState({
		done: true,
		planned: true,
	})

	const CALENDAR_ITEMS = [
		{ id: 'done', label: 'Пройдено', color: c.primary },
		{ id: 'planned', label: 'Запланировано', color: c.notPlanned },
	] as const

	const lessonsCalendarData = lessonDates
		.map((date): [string, number] => [date, date <= today ? 1 : 2])
		.filter(
			([, kind]) =>
				(kind === 1 && calendarVisible.done) ||
				(kind === 2 && calendarVisible.planned),
		)

	const lessonsCalendarOption: EChartsOption = {
		tooltip: {
			position: 'top',
			formatter: (params: unknown) => {
				const point = params as { value?: [string, number] }
				const date = point.value?.[0]
				const kind = point.value?.[1]
				if (!date) return ''
				const label = kind === 1 ? 'Пройдено' : 'Запланировано'
				return `${formatRuDate(date)}<br/>${label}`
			},
		},
		visualMap: {
			show: false,
			type: 'piecewise',
			pieces: [
				{ value: 1, color: c.primary },
				{ value: 2, color: c.notPlanned },
			],
		},
		calendar: {
			range: [courseStart, courseEnd],
			left: 48,
			right: 16,
			top: 28,
			bottom: 44,
			cellSize: ['auto', 16],
			itemStyle: {
				borderWidth: 2,
				borderColor: c.surface,
				color: c.surfaceMuted,
			},
			splitLine: {
				show: true,
				lineStyle: { color: c.border, width: 1 },
			},
			yearLabel: { show: false },
			monthLabel: {
				nameMap: [
					'Янв',
					'Фев',
					'Мар',
					'Апр',
					'Май',
					'Июн',
					'Июл',
					'Авг',
					'Сен',
					'Окт',
					'Ноя',
					'Дек',
				],
				color: c.textSecondary,
				fontSize: 11,
			},
			dayLabel: {
				firstDay: 1,
				nameMap: ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'],
				color: c.textMuted,
				fontSize: 10,
			},
		},
		series: [
			{
				type: 'heatmap',
				coordinateSystem: 'calendar',
				data: lessonsCalendarData,
			},
		],
	}

	const homeworkStatusOption: EChartsOption = {
		tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
		grid: { left: 40, right: 12, top: 24, bottom: 24 },
		xAxis: {
			type: 'category',
			data: ['Домашние задания'],
			splitLine: { show: false },
			axisLabel: { color: '#6b7280', fontSize: 12 },
			axisLine: { lineStyle: { color: '#e8eaf0' } },
		},
		yAxis: {
			type: 'value',
			minInterval: 1,
			axisLabel: { color: '#9ca3af' },
			splitLine: { lineStyle: { color: '#f3f4f8' } },
		},
		series: HOMEWORK_ITEMS.filter(item => homeworkVisible[item.id]).map(item => ({
			name: item.label,
			type: 'bar' as const,
			emphasis: { focus: 'series' as const },
			data: [item.value],
			itemStyle: { color: item.color, borderRadius: [8, 8, 0, 0] },
		})),
	}

	return (
		<div className={styles.chartsStack}>
			<article className={styles.card}>
				<div className={styles.cardHead}>
					<p className={`${styles.cardLabel} ${styles.cardLabelIcon}`}>
						<AttentionIcon size={14} />
						Нужно внимание
					</p>
				</div>
				<AttentionOverview
					items={attentionOverview}
					studentBasePath='/support/students'
					phoneByStudentId={phoneByStudentId}
				/>
			</article>

			<section className={styles.splitRow}>
				<article className={styles.card}>
					<div className={styles.cardHead}>
						<p className={styles.cardLabel}>Посещаемость по группам</p>
						<p className={styles.progressCount}>
							{lowestAttendanceGroup
								? `хуже: ${lowestAttendanceGroup.avgAttendance}%`
								: '—'}
						</p>
					</div>
					<p className={styles.cardHint}>
						В какой группе хуже ходят на занятия?
					</p>
					<Chart option={groupAttendanceOption} height={210} />
				</article>

				<article className={styles.card}>
					<div className={styles.cardHead}>
						<p className={styles.cardLabel}>Домашние задания</p>
						<p className={styles.progressCount}>
							{missedHomework} / {returnedHomework} / {homeworkTotal}
						</p>
					</div>
					<p className={styles.cardHint}>Сколько ДЗ с проблемами?</p>
					<CheckboxGroup
						aria-label='Домашние задания'
						items={HOMEWORK_ITEMS.map(({ id, label, color }) => ({ id, label, color }))}
						checked={homeworkVisible}
						onCheckedChange={(id, next) =>
							setHomeworkVisible(current => ({ ...current, [id]: next }))
						}
					/>
					<Chart option={homeworkStatusOption} height={210} />
				</article>
			</section>

			<article className={styles.card}>
				<div className={styles.cardHead}>
					<p className={styles.cardLabel}>Календарь занятий</p>
					<p className={styles.progressCount}>
						{conductedCount} из {plannedCount} · {avgCourseProgress}%
					</p>
				</div>
				<p className={styles.cardHint}>
					{formatRuDate(courseStart)} — {formatRuDate(courseEnd)} ·{' '}
					{lessonDates.length} занятий
				</p>
				<CheckboxGroup
					aria-label='Календарь занятий'
					items={[...CALENDAR_ITEMS]}
					checked={calendarVisible}
					onCheckedChange={(id, next) =>
						setCalendarVisible(current => ({ ...current, [id]: next }))
					}
				/>
				<Chart option={lessonsCalendarOption} height={220} />
			</article>

			<section className={styles.groupsProgress}>
				<div className={styles.groupsProgressHead}>
					<div>
						<p className={styles.cardLabel}>Прогресс по группам</p>
						<p className={styles.cardHint}>
							Посещаемость и сдача ДЗ по каждой группе
						</p>
					</div>
					<p className={styles.progressCount}>{groupCharts.length} групп</p>
				</div>

				<CheckboxGroup
					aria-label='Серии графиков по группам'
					items={[...GROUP_SERIES_ITEMS]}
					checked={groupSeriesVisible}
					onCheckedChange={(id, next) =>
						setGroupSeriesVisible(current => ({ ...current, [id]: next }))
					}
				/>

				<div className={styles.groupChartsList}>
					{groupCharts.map(group => (
						<article key={group.id} className={styles.card}>
							<div className={styles.cardHead}>
								<div>
									<h3 className={styles.groupChartTitle}>{group.name}</h3>
									<p className={styles.cardHint}>
										{group.studentCount} студентов
									</p>
								</div>
								<p className={styles.progressCount}>
									пос. {group.avgAttendance}% · ДЗ {group.avgHomework}%
								</p>
							</div>
							{group.labels.length === 0 ? (
								<p className={styles.inlineMuted}>Пока нет прошедших занятий</p>
							) : (
								<Chart
								option={buildGroupAreaOption(group, groupSeriesVisible)}
								height={240}
							/>
							)}
						</article>
					))}
				</div>
			</section>
		</div>
	)
}
