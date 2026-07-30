'use client'

/** Графики обзора студента: кольца, что повторить, посещаемость, ДЗ. */

import Link from 'next/link'
import { Chart } from '@/shared/ui/Chart'
import type { TopicToReview } from '@/entities/lesson'
import type { EChartsOption } from 'echarts'
import styles from './page.module.scss'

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
		</div>
	)
}
