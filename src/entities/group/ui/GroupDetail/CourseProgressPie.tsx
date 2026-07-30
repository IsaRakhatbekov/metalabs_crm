'use client'

import type { EChartsOption } from 'echarts'
import { Chart } from '@/shared/ui/Chart'
import styles from './GroupDetail.module.scss'

type CourseProgressPieProps = {
	progress: number
	/** Сколько уроков прошло / сколько запланировано — показывается в центре графика вместо процента. */
	conducted: number
	planned: number
}

export function CourseProgressPie({
	progress,
	conducted,
	planned,
}: CourseProgressPieProps) {
	const done = Math.min(100, Math.max(0, Math.round(progress)))
	const left = Math.max(0, 100 - done)

	const option: EChartsOption = {
		color: ['#7c4dff', '#e8e4f5'],
		tooltip: {
			trigger: 'item',
			formatter: '{b}: {d}%',
		},
		series: [
			{
				type: 'pie',
				radius: ['58%', '78%'],
				center: ['50%', '52%'],
				padAngle: 4,
				itemStyle: {
					borderRadius: 8,
				},
				label: { show: false },
				emphasis: {
					scale: false,
					itemStyle: {
						shadowBlur: 8,
						shadowColor: 'rgba(124, 77, 255, 0.25)',
					},
				},
				data: [
					{ value: done || 0.01, name: 'Пройдено' },
					{ value: left || 0.01, name: 'Осталось' },
				],
			},
		],
	}

	return (
		<div className={styles.progressCard}>
			<span className={styles.metaLabel}>Прогресс курса</span>
			<div className={styles.progressChartWrap}>
				<Chart option={option} height={200} />
				<div className={styles.progressCenter}>
					<span className={styles.progressValue}>
						{conducted}/{planned}
					</span>
				</div>
			</div>
		</div>
	)
}
