'use client'

/** Графики обзора студента: кольца, посещаемость, ДЗ, допуск. */

import { Chart } from '@/shared/ui/Chart'
import type { EChartsOption } from 'echarts'
import styles from './page.module.scss'

type StudentOverviewChartsProps = {
	attendancePercent: number
	attendanceModes: { online: number; offline: number; absent: number }
	attendanceTrendLabels: string[]
	attendanceTrendValues: number[]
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
	admission: {
		attendancePercent: number
		homeworkPercent: number
		examPercent: number
		threshold: number
		admitted: boolean
	}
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
	attendanceTrendLabels,
	attendanceTrendValues,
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
	admission,
}: StudentOverviewChartsProps) {
	const missedDoneCount = Math.max(0, missedHomework.total - missedHomework.missed)
	const admissionScore = Math.round(
		(admission.attendancePercent +
			admission.homeworkPercent +
			admission.examPercent) /
			3,
	)

	const attendanceTrendOption: EChartsOption = {
		color: ['#7c4dff'],
		grid: { left: 36, right: 16, top: 28, bottom: 36 },
		tooltip: { trigger: 'axis' },
		xAxis: {
			type: 'category',
			data: attendanceTrendLabels,
			axisLabel: { color: '#9ca3af', fontSize: 11 },
			axisLine: { lineStyle: { color: '#e8eaf0' } },
		},
		yAxis: {
			type: 'value',
			min: 0,
			max: 1,
			interval: 1,
			axisLabel: {
				color: '#9ca3af',
				formatter: (value: number) => (value === 1 ? 'был' : 'нет'),
			},
			splitLine: { lineStyle: { color: '#f3f4f8' } },
		},
		series: [
			{
				type: 'line',
				smooth: true,
				symbol: 'circle',
				symbolSize: 8,
				areaStyle: { color: 'rgba(124, 77, 255, 0.12)' },
				data: attendanceTrendValues,
			},
		],
	}

	const attendancePieOption: EChartsOption = {
		color: ['#7c4dff', '#9b7bff', '#ef4444'],
		tooltip: { trigger: 'item' },
		legend: {
			orient: 'vertical',
			right: 4,
			top: 'middle',
			icon: 'circle',
			itemWidth: 10,
			itemHeight: 10,
			textStyle: { color: '#6b7280', fontSize: 12 },
		},
		title: {
			text: `${attendancePercent}%`,
			left: '30%',
			top: '42%',
			textAlign: 'center',
			textStyle: { fontSize: 20, fontWeight: 700, color: '#1a1d26' },
		},
		series: [
			{
				type: 'pie',
				radius: ['48%', '70%'],
				center: ['32%', '50%'],
				label: { show: false },
				data: [
					{ name: 'Онлайн', value: attendanceModes.online },
					{ name: 'Офлайн', value: attendanceModes.offline },
					{ name: 'Пропуски', value: attendanceModes.absent },
				],
			},
		],
	}

	const lessonsCalendarData: [string, number][] = lessonDates.map(date => [
		date,
		date <= today ? 1 : 2,
	])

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
			show: true,
			type: 'piecewise',
			orient: 'horizontal',
			left: 'center',
			bottom: 0,
			itemSymbol: 'roundRect',
			itemWidth: 14,
			itemHeight: 14,
			textStyle: { color: '#6b7280', fontSize: 12 },
			pieces: [
				{ value: 1, label: 'Пройдено', color: '#7c4dff' },
				{ value: 2, label: 'Запланировано', color: '#d8dbe6' },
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
				borderColor: '#fff',
				color: '#f3f4f8',
			},
			splitLine: {
				show: true,
				lineStyle: { color: '#e8eaf0', width: 1 },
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
				color: '#6b7280',
				fontSize: 11,
			},
			dayLabel: {
				firstDay: 1,
				nameMap: ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'],
				color: '#9ca3af',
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
		color: ['#ef4444', '#f59e0b', '#7c4dff'],
		legend: {
			data: ['Пропущено', 'Возвращено', 'В порядке'],
			top: 0,
			textStyle: { color: '#6b7280', fontSize: 12 },
		},
		tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
		grid: { left: 40, right: 12, top: 40, bottom: 24 },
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
		series: [
			{
				name: 'Пропущено',
				type: 'bar',
				emphasis: { focus: 'series' },
				data: [missedHomework.missed],
				itemStyle: { borderRadius: [8, 8, 0, 0] },
			},
			{
				name: 'Возвращено',
				type: 'bar',
				emphasis: { focus: 'series' },
				data: [returnedHomework],
				itemStyle: { borderRadius: [8, 8, 0, 0] },
			},
			{
				name: 'В порядке',
				type: 'bar',
				emphasis: { focus: 'series' },
				data: [missedDoneCount],
				itemStyle: { borderRadius: [8, 8, 0, 0] },
			},
		],
	}

	const admissionOption: EChartsOption = {
		grid: { left: 48, right: 24, top: 28, bottom: 36 },
		tooltip: {
			trigger: 'axis',
			valueFormatter: value => `${value}%`,
		},
		xAxis: {
			type: 'category',
			data: ['Посещ.', 'ДЗ', 'Экзамены'],
			axisLabel: { color: '#6b7280', fontSize: 12, fontWeight: 600 },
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
				barWidth: '52%',
				barMaxWidth: 88,
				data: [
					admission.attendancePercent,
					admission.homeworkPercent,
					admission.examPercent,
				],
				itemStyle: { color: '#7c4dff', borderRadius: [10, 10, 0, 0] },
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
					label: {
						formatter: `${admission.threshold}%`,
						color: '#ef4444',
						fontSize: 11,
					},
					lineStyle: { color: '#ef4444', type: 'dashed', width: 2 },
					data: [{ yAxis: admission.threshold }],
				},
			},
		],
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
				<RingStat
					value={admissionScore}
					label='Допуск'
					hint={admission.admitted ? 'Допущен' : 'Ещё рано'}
				/>
			</section>

			<article className={styles.card}>
				<div className={styles.cardHead}>
					<p className={styles.cardLabel}>Динамика посещений</p>
					<p className={styles.progressCount}>последние уроки</p>
				</div>
				<Chart option={attendanceTrendOption} height={220} />
			</article>

			<section className={styles.splitRow}>
				<article className={styles.card}>
					<div className={styles.cardHead}>
						<p className={styles.cardLabel}>Формат занятий</p>
						<p className={styles.progressCount}>{attendancePercent}%</p>
					</div>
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
				<Chart option={lessonsCalendarOption} height={220} />
			</article>

			<article className={styles.card}>
				<div className={styles.cardHead}>
					<p className={styles.cardLabel}>Допуск на стажировку</p>
					<p
						className={
							admission.admitted ? styles.admissionYes : styles.admissionNo
						}
					>
						{admission.admitted ? 'Допущен' : 'Пока нет'}
					</p>
				</div>
				<p className={styles.cardHint}>
					Нужно ≥ {admission.threshold}% по каждому показателю
				</p>
				<Chart option={admissionOption} height={240} />
			</article>
		</div>
	)
}
