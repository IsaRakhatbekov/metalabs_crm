'use client'

/** Мой план: pie-chart активные/выполнено + список активных планов с дедлайном. */

import type { EChartsOption } from 'echarts'
import { useEffect, useState } from 'react'
import type { LeaveReasonFull } from '@/entities/leave-reason'
import { Button } from '@/shared/ui/Button'
import { Chart } from '@/shared/ui/Chart'
import { DeadlineIcon } from '@/shared/ui/icons'
import { Modal } from '@/shared/ui/Modal'
import { formatEmployeeSalary } from '../model/formatEmployeeSalary'
import { summarizeEmployeePlans } from '../model/summarizeEmployeePlans'
import type { EmployeePlan } from '../model/types'
import { PlanProgressPanel, type PlanProgressStudentOption } from './PlanProgressPanel'
import styles from './EmployeePlanSummary.module.scss'

type EmployeePlanSummaryProps = {
	employeeId: string
	plans: EmployeePlan[]
	students: PlanProgressStudentOption[]
	leaveReasons: LeaveReasonFull[]
}

/** Сколько дней после выполнения плана ещё показывать поздравление. */
const CELEBRATION_WINDOW_DAYS = 3
const CELEBRATED_PLANS_KEY = 'metalabs-celebrated-plans'

function formatDate(value: string): string {
	const [year, month, day] = value.split('-')
	if (!year || !month || !day) return value
	return `${day}.${month}.${year}`
}

function todayValue(): string {
	const now = new Date()
	const y = now.getFullYear()
	const m = String(now.getMonth() + 1).padStart(2, '0')
	const d = String(now.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

function daysSince(fromDate: string, today: string): number {
	const msPerDay = 24 * 60 * 60 * 1000
	const diff =
		new Date(`${today}T00:00:00`).getTime() -
		new Date(`${fromDate}T00:00:00`).getTime()
	return Math.round(diff / msPerDay)
}

function readCelebratedIds(): string[] {
	try {
		const raw = window.localStorage.getItem(CELEBRATED_PLANS_KEY)
		const parsed = raw ? JSON.parse(raw) : []
		return Array.isArray(parsed) ? parsed : []
	} catch {
		return []
	}
}

export function EmployeePlanSummary({
	employeeId,
	plans,
	students,
	leaveReasons,
}: EmployeePlanSummaryProps) {
	const summary = summarizeEmployeePlans(plans)
	const total = summary.activeCount + summary.fulfilledCount
	const [celebratePlan, setCelebratePlan] = useState<EmployeePlan | null>(null)

	useEffect(() => {
		const today = todayValue()
		const celebratedIds = readCelebratedIds()

		const candidate = plans.find(plan => {
			if (plan.status !== 'fulfilled' || !plan.fulfilledAt) return false
			if (celebratedIds.includes(plan.id)) return false
			const age = daysSince(plan.fulfilledAt, today)
			return age >= 0 && age <= CELEBRATION_WINDOW_DAYS
		})

		if (candidate) setCelebratePlan(candidate)
	}, [plans])

	const closeCelebration = () => {
		if (!celebratePlan) return
		try {
			const celebratedIds = readCelebratedIds()
			window.localStorage.setItem(
				CELEBRATED_PLANS_KEY,
				JSON.stringify([...celebratedIds, celebratePlan.id]),
			)
		} catch {
			/* localStorage недоступен — просто закрываем без сохранения */
		}
		setCelebratePlan(null)
	}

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
								<DeadlineIcon size={14} />
								Дедлайн: {formatDate(plan.deadline)}
							</p>
							<PlanProgressPanel
								employeeId={employeeId}
								plan={plan}
								canLog
								canRevoke
								students={students}
								leaveReasons={leaveReasons}
							/>
						</li>
					))}
				</ul>
			) : null}

			<Modal
				open={Boolean(celebratePlan)}
				onClose={closeCelebration}
				title='План выполнен!'
			>
				{celebratePlan ? (
					<div className={styles.celebration}>
						<span className={styles.celebrationMark} aria-hidden>
							✓
						</span>
						<p className={styles.celebrationTitle}>{celebratePlan.title}</p>
						<p className={styles.celebrationText}>
							Поздравляем с выполнением плана! Премия{' '}
							{formatEmployeeSalary(celebratePlan.bonusAmount)}.
						</p>
						<Button onClick={closeCelebration}>Спасибо!</Button>
					</div>
				) : null}
			</Modal>
		</article>
	)
}
