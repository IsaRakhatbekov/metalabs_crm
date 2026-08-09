'use client'

/**
 * «Доходы и расходы» — по образцу официального примера ECharts «Multiple Y Axes»
 * (echarts.apache.org/examples, multiple-y-axis): 2 столбика + линия, каждая
 * серия на СВОЕЙ отдельной оси Y (та же структура, что Evaporation/Precipitation/
 * Temperature в оригинале — там тоже 2 бара + линия на 3 разных осях).
 * Доходы и расходы — каждый в своём масштабе, «Итог» — линия, которая уходит
 * ниже нуля на своей оси в убыточные периоды.
 */

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import type { EChartsOption } from 'echarts'
import { Chart } from '@/shared/ui/Chart'
import { CheckboxGroup } from '@/shared/ui/Checkbox'
import { DateRangeField } from '@/shared/ui/DateRangeField'
import type { NetChartPeriod } from './resolveNetChartRange'
import styles from '../page.module.scss'

export type NetChartPoint = {
	key: string
	label: string
	income: number
	expense: number
	net: number
}

type DirectorNetChartProps = {
	points: NetChartPoint[]
	period: NetChartPeriod
	customFrom: string
	customTo: string
}

const PERIOD_OPTIONS: { value: NetChartPeriod; label: string }[] = [
	{ value: '12m', label: '12 мес' },
	{ value: '6m', label: '6 мес' },
	{ value: '3m', label: '3 мес' },
	{ value: '1m', label: '1 мес' },
	{ value: 'week', label: 'Неделя' },
	{ value: 'custom', label: 'Свой период' },
]

const SERIES_ITEMS = [
	{ id: 'income', label: 'Доходы', color: '#5070DD' },
	{ id: 'expense', label: 'Расходы', color: '#B6D634' },
	{ id: 'net', label: 'Итог', color: '#F04438' },
] as const

type SeriesKey = (typeof SERIES_ITEMS)[number]['id']

const COLOR = {
	income: '#5070DD',
	expense: '#B6D634',
	net: '#F04438',
	axis: '#98A2B3',
} as const

function formatMoney(amount: number): string {
	return `${amount.toLocaleString('ru-RU')} сом`
}

export function DirectorNetChart({
	points,
	period,
	customFrom,
	customTo,
}: DirectorNetChartProps) {
	const router = useRouter()
	const [visible, setVisible] = useState<Record<SeriesKey, boolean>>({
		income: true,
		expense: true,
		net: true,
	})

	const pushPeriod = (
		nextPeriod: NetChartPeriod,
		nextFrom = customFrom,
		nextTo = customTo,
	) => {
		const params = new URLSearchParams()
		params.set('netPeriod', nextPeriod)
		if (nextPeriod === 'custom') {
			if (nextFrom) params.set('netFrom', nextFrom)
			if (nextTo) params.set('netTo', nextTo)
		}
		router.push(`/director/payments?${params.toString()}#net-chart`)
	}

	const option: EChartsOption = {
		color: [COLOR.income, COLOR.expense, COLOR.net],
		legend: { show: false },
		tooltip: {
			trigger: 'axis',
			axisPointer: { type: 'cross' },
			formatter: (raw: unknown) => {
				const items = Array.isArray(raw) ? raw : [raw]
				const first = items[0] as { dataIndex: number; axisValue: string }
				const point = points[first.dataIndex]
				if (!point) return ''
				const lines = [`<strong>${first.axisValue}</strong>`]
				if (visible.income) lines.push(`Доходы: ${formatMoney(point.income)}`)
				if (visible.expense) lines.push(`Расходы: ${formatMoney(point.expense)}`)
				if (visible.net) lines.push(`Итог: ${formatMoney(point.net)}`)
				return lines.join('<br/>')
			},
		},
		grid: { left: 16, right: 120, top: 48, bottom: 8, containLabel: true },
		xAxis: [
			{
				type: 'category',
				axisTick: { alignWithLabel: true },
				data: points.map(point => point.label),
				axisLine: { show: false },
				axisLabel: { color: COLOR.axis, fontSize: 12, fontWeight: 500 },
			},
		],
		yAxis: [
			{
				type: 'value',
				name: 'Доходы',
				position: 'right',
				alignTicks: true,
				show: visible.income,
				axisLine: { show: true, lineStyle: { color: COLOR.income } },
				axisLabel: { formatter: (value: number) => `${value / 1000}K` },
			},
			{
				type: 'value',
				name: 'Расходы',
				position: 'right',
				alignTicks: true,
				offset: 80,
				show: visible.expense,
				axisLine: { show: true, lineStyle: { color: COLOR.expense } },
				axisLabel: { formatter: (value: number) => `${value / 1000}K` },
			},
			{
				type: 'value',
				name: 'Итог',
				position: 'left',
				alignTicks: true,
				show: visible.net,
				axisLine: { show: true, lineStyle: { color: COLOR.net } },
				axisLabel: { formatter: (value: number) => `${value / 1000}K` },
			},
		],
		series: [
			visible.income
				? {
						name: 'Доходы',
						type: 'bar' as const,
						yAxisIndex: 0,
						data: points.map(point => point.income),
						barMaxWidth: 22,
					}
				: null,
			visible.expense
				? {
						name: 'Расходы',
						type: 'bar' as const,
						yAxisIndex: 1,
						data: points.map(point => point.expense),
						barMaxWidth: 22,
					}
				: null,
			visible.net
				? {
						name: 'Итог',
						type: 'line' as const,
						yAxisIndex: 2,
						data: points.map(point => point.net),
						symbol: 'circle',
						symbolSize: 6,
						lineStyle: { width: 2.5 },
					}
				: null,
		].filter((series): series is NonNullable<typeof series> => series !== null),
	}

	return (
		<article id='net-chart' className={styles.panel}>
			<header className={styles.panelHead}>
				<h3 className={styles.panelTitle}>Доходы и расходы</h3>
			</header>

			<div className={styles.netChartControls}>
				{PERIOD_OPTIONS.map(option => (
					<button
						key={option.value}
						type='button'
						className={[
							styles.payFilterTab,
							period === option.value ? styles.payFilterTabActive : '',
						]
							.filter(Boolean)
							.join(' ')}
						onClick={() => pushPeriod(option.value)}
					>
						{option.label}
					</button>
				))}

				{period === 'custom' ? (
					<div className={styles.netChartCustomRange}>
						<DateRangeField
							fromValue={customFrom}
							toValue={customTo}
							onChangeFrom={value => pushPeriod('custom', value, customTo)}
							onChangeTo={value => pushPeriod('custom', customFrom, value)}
						/>
					</div>
				) : null}
			</div>

			<CheckboxGroup
				aria-label='Серии'
				items={[...SERIES_ITEMS]}
				checked={visible}
				onCheckedChange={(id, next) =>
					setVisible(current => ({ ...current, [id]: next }))
				}
			/>

			<Chart
				key={`${visible.income}-${visible.expense}-${visible.net}`}
				option={option}
				height={280}
			/>
		</article>
	)
}
