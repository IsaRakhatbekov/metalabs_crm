'use client'

/** Мой план: pie-chart активные/выполнено + список активных планов с дедлайном. */

import type { EChartsOption } from 'echarts'
import { Chart } from '@/shared/ui/Chart'
import { formatEmployeeSalary } from '../model/formatEmployeeSalary'
import { summarizeEmployeePlans } from '../model/summarizeEmployeePlans'
import type { EmployeePlan } from '../model/types'
import styles from './EmployeePlanSummary.module.scss'

type EmployeePlanSummaryProps = {
	plans: EmployeePlan[]
}

function formatDate(value: string): string {
	const [year, month, day] = value.split('-')
	if (!year || !month || !day) return value
	return `${day}.${month}.${year}`
}

export function EmployeePlanSummary({ plans }: EmployeePlanSummaryProps) {
	const summary = summarizeEmployeePlans(plans)
	const total = summary.activeCount + summary.fulfilledCount

	const option: EChartsOption = {
		tooltip: { trigger: 'item', formatter: '{b}: {c}' },
		series: [
			{
				type: 'pie',
				radius: ['58%', '82%'],
				center: ['50%', '50%'],
				padAngle: 4,
				itemStyle: { borderRadius: 8 },
				label: { show: false },
				data: [
					{
						value: summary.activeCount || 0.01,
						name: 'Активные',
						itemStyle: { color: '#7c4dff' },
					},
					{
						value: summary.fulfilledCount || 0.01,
						name: 'Выполнено',
						itemStyle: { color: '#22c55e' },
					},
				],
			},
		],
	}

	return (
		<article className={styles.card}>
			<h2 className={styles.title}>Мой план</h2>

			{total === 0 ? (
				<p className={styles.empty}>Пока нет планов от директора</p>
			) : (
				<div className={styles.summaryRow}>
					<div className={styles.chartWrap}>
						<Chart option={option} height={92} />
						<div className={styles.chartCenter}>
							<span className={styles.chartValue}>{summary.activeCount}</span>
						</div>
					</div>

					<div className={styles.legend}>
						<span className={styles.legendItem}>
							<i className={styles.dotActive} /> Активные{' '}
							<strong>{summary.activeCount}</strong>
						</span>
						<span className={styles.legendItem}>
							<i className={styles.dotDone} /> Выполнено{' '}
							<strong>{summary.fulfilledCount}</strong>
						</span>
					</div>
				</div>
			)}

			{summary.activePlans.length > 0 ? (
				<ul className={styles.planList}>
					{summary.activePlans.map(plan => (
						<li key={plan.id} className={styles.planItem}>
							<p className={styles.planTitle}>{plan.title}</p>
							{plan.description ? (
								<p className={styles.planDescription}>{plan.description}</p>
							) : null}
							<div className={styles.planStats}>
								<span className={styles.planStat}>
									<span className={styles.planStatLabel}>Цель</span>
									<span className={styles.planStatValue}>
										{plan.targetValue}
									</span>
								</span>
								<span className={styles.planStat}>
									<span className={styles.planStatLabel}>Премия</span>
									<span className={styles.planStatValue}>
										{formatEmployeeSalary(plan.bonusAmount)}
									</span>
								</span>
							</div>
							<p className={styles.planDeadline}>
								Дедлайн: {formatDate(plan.deadline)}
							</p>
						</li>
					))}
				</ul>
			) : null}
		</article>
	)
}
