'use client'

/**
 * Студенты: новые / активные / отчисленные по периоду.
 * Данные только через calcStudentEnrollmentSeries.
 */

import {
	calcStudentEnrollmentSeries,
	type EnrollmentPeriod,
	type StudentStatus,
} from '@/entities/student'
import { Chart } from '@/shared/ui/Chart'
import { CheckboxGroup } from '@/shared/ui/Checkbox'
import type { EChartsOption } from 'echarts'
import { useState } from 'react'
import styles from './page.module.scss'

export type StudentEnrollmentPoint = {
	enrolledAt: string
	status: StudentStatus
	statusChangedAt: string | null
}

type DirectorStudentsChartProps = {
	today: string
	students: StudentEnrollmentPoint[]
}

type SeriesKey = 'active' | 'new' | 'expelled'

const PERIODS: Array<{ key: EnrollmentPeriod; label: string }> = [
	{ key: '12m', label: '12 месяцев' },
	{ key: '30d', label: '30 дней' },
	{ key: '7d', label: '7 дней' },
]

const SERIES_ITEMS = [
	{ id: 'active', label: 'Активные', color: '#7A5AF8' },
	{ id: 'new', label: 'Новые', color: '#2B69F3' },
	{ id: 'expelled', label: 'Отчисленные', color: '#F04438' },
] as const

const COLOR = {
	active: '#7A5AF8',
	neu: '#2B69F3',
	expelled: '#F04438',
	axis: '#98A2B3',
	grid: '#F2F4F7',
} as const

function periodCompareLabel(period: EnrollmentPeriod): string {
	if (period === '12m') return 'за прошлые 12 мес'
	if (period === '30d') return 'за предыдущие 30 дней'
	return 'за предыдущие 7 дней'
}

function periodCurrentLabel(period: EnrollmentPeriod): string {
	if (period === '12m') return 'за 12 мес'
	if (period === '30d') return 'за 30 дней'
	return 'за 7 дней'
}

function deltaPercent(current: number, previous: number): number | null {
	if (previous <= 0) return null
	return Math.round(((current - previous) / previous) * 1000) / 10
}

function compareTone(
	current: number,
	previous: number,
): 'up' | 'down' | 'neutral' {
	if (current > previous) return 'up'
	if (current < previous) return 'down'
	return 'neutral'
}

function compareArrow(tone: 'up' | 'down' | 'neutral'): string {
	if (tone === 'up') return '↗'
	if (tone === 'down') return '↘'
	return '→'
}

export function DirectorStudentsChart({
	today,
	students,
}: DirectorStudentsChartProps) {
	const [period, setPeriod] = useState<EnrollmentPeriod>('12m')
	const [visible, setVisible] = useState<Record<SeriesKey, boolean>>({
		active: true,
		new: true,
		expelled: true,
	})

	const { points, totals, previousTotals } = calcStudentEnrollmentSeries(
		students,
		period,
		today,
	)

	const currentLabel = periodCurrentLabel(period)
	const previousLabel = periodCompareLabel(period)

	const stats = [
		{
			key: 'active' as const,
			title: 'Активные',
			value: totals.activeCount,
			previous: previousTotals.activeCount,
			hint: 'сейчас',
		},
		{
			key: 'new' as const,
			title: 'Новые',
			value: totals.newCount,
			previous: previousTotals.newCount,
			hint: currentLabel,
		},
		{
			key: 'expelled' as const,
			title: 'Отчисленные',
			value: totals.expelledCount,
			previous: previousTotals.expelledCount,
			hint: currentLabel,
		},
	]

	const hasData = points.some(
		point =>
			point.newCount > 0 ||
			point.expelledCount > 0 ||
			point.activeCount > 0,
	)

	const toggleSeries = (key: SeriesKey, next: boolean) => {
		setVisible(current => ({ ...current, [key]: next }))
	}

	const option: EChartsOption = {
		color: [COLOR.active, COLOR.neu, COLOR.expelled],
		tooltip: {
			trigger: 'axis',
			axisPointer: { type: 'line', lineStyle: { type: 'dashed' } },
		},
		legend: {
			show: false,
			selected: {
				Активные: visible.active,
				Новые: visible.new,
				Отчисленные: visible.expelled,
			},
		},
		grid: {
			left: 64,
			right: 16,
			top: 16,
			bottom: 8,
			containLabel: true,
		},
		xAxis: {
			type: 'category',
			data: points.map(point => point.label),
			boundaryGap: false,
			axisTick: { show: false },
			axisLine: { show: false },
			axisLabel: {
				color: COLOR.axis,
				fontSize: 12,
				fontWeight: 500,
				hideOverlap: true,
			},
		},
		yAxis: {
			type: 'value',
			name: 'Студентов',
			nameLocation: 'middle',
			nameGap: 48,
			min: 0,
			minInterval: 1,
			splitLine: { lineStyle: { color: COLOR.grid } },
			axisLabel: {
				color: COLOR.axis,
				fontSize: 12,
				margin: 12,
			},
			nameTextStyle: {
				color: COLOR.axis,
				fontSize: 12,
				fontWeight: 600,
			},
		},
		series: [
			{
				name: 'Активные',
				type: 'line',
				data: visible.active
					? points.map(point => point.activeCount)
					: [],
				smooth: 0.25,
				symbol: 'circle',
				symbolSize: 7,
				lineStyle: { width: 2.5, color: COLOR.active },
				itemStyle: { color: COLOR.active },
				areaStyle: visible.active
					? {
							color: {
								type: 'linear',
								x: 0,
								y: 0,
								x2: 0,
								y2: 1,
								colorStops: [
									{ offset: 0, color: `${COLOR.active}33` },
									{ offset: 1, color: `${COLOR.active}05` },
								],
							},
						}
					: undefined,
			},
			{
				name: 'Новые',
				type: 'line',
				data: visible.new ? points.map(point => point.newCount) : [],
				smooth: 0.25,
				symbol: 'circle',
				symbolSize: 7,
				lineStyle: { width: 2.5, color: COLOR.neu },
				itemStyle: { color: COLOR.neu },
			},
			{
				name: 'Отчисленные',
				type: 'line',
				data: visible.expelled
					? points.map(point => point.expelledCount)
					: [],
				smooth: 0.25,
				symbol: 'circle',
				symbolSize: 7,
				lineStyle: { width: 2.5, color: COLOR.expelled },
				itemStyle: { color: COLOR.expelled },
			},
		],
	}

	return (
		<section className={styles.attendanceSection}>
			<header className={styles.attendanceHead}>
				<h2 className={styles.sectionTitle}>Студенты</h2>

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

			<div className={styles.studentStats}>
				{stats.map(stat => {
					const tone = compareTone(stat.value, stat.previous)
					const delta = deltaPercent(stat.value, stat.previous)

					return (
						<div key={stat.key} className={styles.studentStat}>
							<span className={styles.studentStatTitle}>{stat.title}</span>
							<span className={styles.studentStatValue}>{stat.value}</span>
							<span className={styles.studentStatHint}>{stat.hint}</span>
							<span
								className={[
									styles.studentStatCompare,
									tone === 'up'
										? styles.deltaUp
										: tone === 'down'
											? styles.deltaDown
											: styles.deltaNeutral,
								].join(' ')}
							>
								{compareArrow(tone)} было {stat.previous} {previousLabel}
								{delta !== null && delta !== 0
									? ` · ${Math.abs(delta)}%`
									: ''}
							</span>
						</div>
					)
				})}
			</div>

			<CheckboxGroup
				aria-label='Серии'
				items={[...SERIES_ITEMS]}
				checked={visible}
				onCheckedChange={(id, next) => toggleSeries(id as SeriesKey, next)}
			/>

			{hasData ? (
				<Chart option={option} height={320} />
			) : (
				<p className={styles.empty}>Нет данных за выбранный период</p>
			)}
		</section>
	)
}
