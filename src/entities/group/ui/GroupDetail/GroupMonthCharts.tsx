'use client'

/** Линейный график по урокам текущего месяца (стиль line-sections). */

import { Chart } from '@/shared/ui/Chart'
import { CheckboxGroup } from '@/shared/ui/Checkbox'
import type { EChartsOption } from 'echarts'
import { useState } from 'react'
import type { GroupMonthLessonPoint } from '../../model/calcGroupStats'
import styles from './GroupDetail.module.scss'

type GroupMonthChartsProps = {
	monthLabel: string
	points: GroupMonthLessonPoint[]
}

const SERIES_ITEMS = [
	{ id: 'attendance', label: 'Посещаемость', color: '#2B69F3' },
	{ id: 'homework', label: 'Домашние задания', color: '#7A5AF8' },
] as const

type SeriesKey = (typeof SERIES_ITEMS)[number]['id']

const COLOR = {
	attendance: '#2B69F3',
	homework: '#7A5AF8',
	axis: '#98A2B3',
	grid: '#F2F4F7',
	mark: 'rgba(43, 105, 243, 0.08)',
} as const

function toChartValue(value: number | null): number | '-' {
	return value === null ? '-' : value
}

/** Недельные зоны по урокам — как markArea в line-sections. */
function buildWeekMarkAreas(points: GroupMonthLessonPoint[]) {
	const areas: Array<[{ name: string; xAxis: string }, { xAxis: string }]> = []
	let index = 0

	while (index < points.length) {
		const week = Math.floor((Number(points[index]!.date.slice(8, 10)) - 1) / 7)
		let end = index + 1
		while (
			end < points.length &&
			Math.floor((Number(points[end]!.date.slice(8, 10)) - 1) / 7) === week
		) {
			end += 1
		}

		if (week % 2 === 1) {
			areas.push([
				{ name: '', xAxis: points[index]!.label },
				{ xAxis: points[end - 1]!.label },
			])
		}

		index = end
	}

	return areas
}

function buildMonthLineOption(
	points: GroupMonthLessonPoint[],
	visible: Record<SeriesKey, boolean>,
): EChartsOption {
	const labels = points.map(point => point.label)
	const attendance = points.map(point => toChartValue(point.attendancePercent))
	const homework = points.map(point => toChartValue(point.homeworkPercent))
	const markAreas = buildWeekMarkAreas(points)

	const series = [
		visible.attendance
			? {
					name: 'Посещаемость',
					type: 'line' as const,
					smooth: true,
					symbol: 'circle',
					symbolSize: 8,
					showSymbol: true,
					connectNulls: false,
					itemStyle: { color: COLOR.attendance },
					lineStyle: { width: 3, color: COLOR.attendance },
					data: attendance,
					markArea:
						markAreas.length > 0
							? {
									itemStyle: { color: COLOR.mark },
									data: markAreas,
								}
							: undefined,
				}
			: null,
		visible.homework
			? {
					name: 'Домашние задания',
					type: 'line' as const,
					smooth: true,
					symbol: 'circle',
					symbolSize: 8,
					showSymbol: true,
					connectNulls: false,
					itemStyle: { color: COLOR.homework },
					lineStyle: { width: 3, color: COLOR.homework },
					data: homework,
				}
			: null,
	].filter((item): item is NonNullable<typeof item> => item !== null)

	return {
		legend: { show: false },
		tooltip: {
			trigger: 'axis',
			axisPointer: { type: 'cross' },
			formatter: (params: unknown) => {
				const items = Array.isArray(params) ? params : [params]
				const index =
					typeof items[0] === 'object' &&
					items[0] !== null &&
					'dataIndex' in items[0]
						? Number((items[0] as { dataIndex: number }).dataIndex)
						: 0
				const point = points[index]
				if (!point) return ''

				const lines = [
					`<div style="font-weight:600;margin-bottom:4px">${point.label} · ${point.topic}</div>`,
				]

				for (const item of items) {
					if (!item || typeof item !== 'object') continue
					const row = item as {
						marker?: string
						seriesName?: string
						value?: number | string
					}
					const raw = row.value
					const value =
						typeof raw === 'number'
							? `${raw}%`
							: raw === '-' || raw === undefined
								? '—'
								: `${raw}%`
					lines.push(
						`${row.marker ?? ''}${row.seriesName ?? ''}: <b>${value}</b>`,
					)
				}

				return lines.join('<br/>')
			},
		},
		grid: { left: 52, right: 24, top: 24, bottom: 40 },
		xAxis: {
			type: 'category',
			boundaryGap: false,
			data: labels,
			axisLabel: { fontSize: 13, color: COLOR.axis },
			axisLine: { lineStyle: { color: COLOR.grid } },
			axisTick: { show: false },
		},
		yAxis: {
			type: 'value',
			min: 0,
			max: 100,
			axisLabel: {
				fontSize: 13,
				color: COLOR.axis,
				formatter: '{value}%',
			},
			axisPointer: { snap: true },
			splitLine: { lineStyle: { color: COLOR.grid } },
		},
		series,
	}
}

export function GroupMonthCharts({
	monthLabel,
	points,
}: GroupMonthChartsProps) {
	const [visible, setVisible] = useState<Record<SeriesKey, boolean>>({
		attendance: true,
		homework: true,
	})

	const hasData = points.some(
		point => point.attendancePercent !== null || point.homeworkPercent !== null,
	)
	const hasVisibleSeries = visible.attendance || visible.homework

	return (
		<article className={styles.chartCard}>
			<h3 className={styles.chartTitle}>Уроки · {monthLabel}</h3>

			{hasData ? (
				<>
					<CheckboxGroup
						aria-label='Серии'
						items={[...SERIES_ITEMS]}
						checked={visible}
						onCheckedChange={(id, next) =>
							setVisible(current => ({
								...current,
								[id as SeriesKey]: next,
							}))
						}
					/>

					{hasVisibleSeries ? (
						<Chart
							key={`${visible.attendance}-${visible.homework}`}
							option={buildMonthLineOption(points, visible)}
							height={340}
						/>
					) : (
						<p className={styles.chartEmpty}>Выберите хотя бы одну серию</p>
					)}
				</>
			) : (
				<p className={styles.chartEmpty}>
					В этом месяце пока нет уроков с данными по посещаемости или ДЗ
				</p>
			)}
		</article>
	)
}
