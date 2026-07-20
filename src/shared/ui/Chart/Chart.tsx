'use client'

import type { EChartsOption } from 'echarts'
import ReactECharts from 'echarts-for-react'
import styles from './Chart.module.scss'

type ChartProps = {
	option: EChartsOption
	height?: number | string
	className?: string
}

export function Chart({ option, height = 220, className }: ChartProps) {
	return (
		<div className={[styles.root, className].filter(Boolean).join(' ')}>
			<ReactECharts
				option={option}
				style={{ height, width: '100%' }}
				opts={{ renderer: 'canvas' }}
				notMerge
				lazyUpdate
			/>
		</div>
	)
}
