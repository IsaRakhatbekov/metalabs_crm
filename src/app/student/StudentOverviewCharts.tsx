'use client'

/** Графики обзора студента: кольца, что повторить, посещаемость, ДЗ. */

import Link from 'next/link'
import { useState } from 'react'
import { Chart } from '@/shared/ui/Chart'
import { CheckboxGroup } from '@/shared/ui/Checkbox'
import type { TopicToReview } from '@/entities/lesson'
import { useTheme } from '@/shared/lib/theme/useTheme'
import type { EChartsOption } from 'echarts'
import styles from './page.module.scss'

/** Цвета для inline-стилей ECharts — canvas не читает CSS var, дублируем значения из globals.css. */
const CHART_COLORS = {
	light: {
		text: '#1a1d26',
		textSecondary: '#6b7280',
		textMuted: '#9ca3af',
		border: '#e8eaf0',
		surface: '#ffffff',
		surfaceMuted: '#f3f4f8',
		notPlanned: '#d8dbe6',
		primary: '#7c4dff',
		primarySoft: '#9b7bff',
		danger: '#ef4444',
	},
	dark: {
		text: '#e8e9ee',
		textSecondary: '#a3a7b7',
		textMuted: '#767b8c',
		border: '#2a2d3a',
		surface: '#171922',
		surfaceMuted: '#1f212c',
		notPlanned: '#3a3e4d',
		primary: '#9b7bff',
		primarySoft: '#7c4dff',
		danger: '#f87171',
	},
} as const

type StudentOverviewChartsProps = {
	attendancePercent: number
	attendanceModes: { online: number; offline: number; absent: number }
	conductedCount: number
	plannedCount: number
	courseProgress: number
	courseStart: string
	courseEnd: string
	lessonDates: string[]
	today: string
	missedHomework: { missed: number; total: number }
	returnedHomework: number
	homeworkDonePercent: number
	topicsToReview: TopicToReview[]
}

function formatRuDate(value: string): string {
	const [year, month, day] = value.split('-')
	if (!year || !month || !day) return value
	return `${day}.${month}.${year}`
}

function RingStat({
	value,
	label,
	hint,
}: {
	value: number
	label: string
	hint?: string
}) {
	const pct = Math.max(0, Math.min(100, Math.round(value)))

	return (
		<article className={styles.ringCard}>
			<div
				className={styles.ring}
				style={{
					background: `conic-gradient(var(--color-primary) ${pct}%, var(--color-surface-muted) 0)`,
				}}
				aria-hidden
			>
				<span className={styles.ringInner}>{pct}%</span>
			</div>
			<p className={styles.ringLabel}>{label}</p>
			{hint ? <p className={styles.ringHint}>{hint}</p> : null}
		</article>
	)
}

export function StudentOverviewCharts({
	attendancePercent,
	attendanceModes,
	conductedCount,
	plannedCount,
	courseProgress,
	courseStart,
	courseEnd,
	lessonDates,
	today,
	missedHomework,
	returnedHomework,
	homeworkDonePercent,
	topicsToReview,
}: StudentOverviewChartsProps) {
	const missedDoneCount = Math.max(0, missedHomework.total - missedHomework.missed)
	const theme = useTheme()
	const c = CHART_COLORS[theme]

	const [attendanceVisible, setAttendanceVisible] = useState({
		online: true,
		offline: true,
		absent: true,
	})

	const ATTENDANCE_ITEMS = [
		{ id: 'online', label: 'Онлайн', color: c.primary, value: attendanceModes.online },
		{ id: 'offline', label: 'Офлайн', color: c.primarySoft, value: attendanceModes.offline },
		{ id: 'absent', label: 'Пропуски', color: c.danger, value: attendanceModes.absent },
	] as const

	const attendancePieOption: EChartsOption = {
		tooltip: { trigger: 'item' },
		title: {
			text: `${attendancePercent}%`,
			left: '30%',
			top: '42%',
			textAlign: 'center',
			textStyle: { fontSize: 20, fontWeight: 700, color: c.text },
		},
		series: [
			{
				type: 'pie',
				radius: ['48%', '70%'],
				center: ['32%', '50%'],
				label: { show: false },
				data: ATTENDANCE_ITEMS.filter(item => attendanceVisible[item.id]).map(
					item => ({
						name: item.label,
						value: item.value,
						itemStyle: { color: item.color },
					}),
				),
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

	const [homeworkVisible, setHomeworkVisible] = useState({
		missed: true,
		returned: true,
		ok: true,
	})

	const HOMEWORK_ITEMS = [
		{ id: 'missed', label: 'Пропущено', color: c.danger, value: missedHomework.missed },
		{ id: 'returned', label: 'Возвращено', color: '#f59e0b', value: returnedHomework },
		{ id: 'ok', label: 'В порядке', color: c.primary, value: missedDoneCount },
	] as const

	const homeworkStatusOption: EChartsOption = {
		tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
		grid: { left: 40, right: 12, top: 24, bottom: 24 },
		xAxis: {
			type: 'category',
			data: ['Домашние задания'],
			splitLine: { show: false },
			axisLabel: { color: c.textSecondary, fontSize: 12 },
			axisLine: { lineStyle: { color: c.border } },
		},
		yAxis: {
			type: 'value',
			minInterval: 1,
			axisLabel: { color: c.textMuted },
			splitLine: { lineStyle: { color: c.surfaceMuted } },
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
			<section className={styles.ringsRow}>
				<RingStat
					value={attendancePercent}
					label='Посещаемость'
					hint={`${attendanceModes.online + attendanceModes.offline} из ${attendanceModes.online + attendanceModes.offline + attendanceModes.absent}`}
				/>
				<RingStat
					value={courseProgress}
					label='Прогресс курса'
					hint={`${conductedCount} / ${plannedCount}`}
				/>
				<RingStat
					value={homeworkDonePercent}
					label='Домашние задания'
					hint={`пропущено ${missedHomework.missed}`}
				/>
			</section>

			<article className={styles.card}>
				<div className={styles.cardHead}>
					<p className={styles.cardLabel}>Рекомендуем повторить</p>
					<p className={styles.progressCount}>{topicsToReview.length}</p>
				</div>
				{topicsToReview.length === 0 ? (
					<p className={styles.cardHint}>Пропусков нет — повторять пока нечего</p>
				) : (
					<ul className={styles.reviewList}>
						{topicsToReview.map(item => (
							<li key={item.lessonId}>
								<Link
									href={`/student/lessons/${item.lessonId}`}
									className={styles.reviewItem}
								>
									<span className={styles.reviewTopic}>{item.topic}</span>
									<span className={styles.reviewDate}>
										пропущено {formatRuDate(item.date)}
									</span>
								</Link>
							</li>
						))}
					</ul>
				)}
			</article>

			<section className={styles.splitRow}>
				<article className={styles.card}>
					<div className={styles.cardHead}>
						<p className={styles.cardLabel}>Формат занятий</p>
						<p className={styles.progressCount}>
							{attendanceModes.online + attendanceModes.offline}/
							{attendanceModes.online +
								attendanceModes.offline +
								attendanceModes.absent}
						</p>
					</div>
					<CheckboxGroup
						aria-label='Посещаемость'
						items={ATTENDANCE_ITEMS.map(({ id, label, color }) => ({ id, label, color }))}
						checked={attendanceVisible}
						onCheckedChange={(id, next) =>
							setAttendanceVisible(current => ({ ...current, [id]: next }))
						}
					/>
					<Chart option={attendancePieOption} height={210} />
				</article>

				<article className={styles.card}>
					<div className={styles.cardHead}>
						<p className={styles.cardLabel}>Домашние задания</p>
						<p className={styles.progressCount}>
							{missedHomework.missed} / {returnedHomework} /{' '}
							{missedHomework.total}
						</p>
					</div>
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
					<p className={styles.cardLabel}>Календарь курса</p>
					<p className={styles.progressCount}>
						{conductedCount} из {plannedCount} · {courseProgress}%
					</p>
				</div>
				<p className={styles.cardHint}>
					{formatRuDate(courseStart)} — {formatRuDate(courseEnd)} ·{' '}
					{lessonDates.length} занятий
				</p>
				<CheckboxGroup
					aria-label='Календарь курса'
					items={[...CALENDAR_ITEMS]}
					checked={calendarVisible}
					onCheckedChange={(id, next) =>
						setCalendarVisible(current => ({ ...current, [id]: next }))
					}
				/>
				<Chart option={lessonsCalendarOption} height={220} />
			</article>
		</div>
	)
}
