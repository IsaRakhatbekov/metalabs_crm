/** Сводка справа: статусы ДЗ (клик фильтрует список) + посещаемость. */

'use client'

import { Chart } from '@/shared/ui/Chart'
import { DeadlineIcon } from '@/shared/ui/icons'
import type { EChartsOption } from 'echarts'
import styles from './page.module.scss'

export type LessonsHwFilter = 'all' | 'todo' | 'overdue' | 'returned' | 'done'

type StudentLessonsStatsProps = {
	filter: LessonsHwFilter
	onFilterChange: (filter: LessonsHwFilter) => void
	todoCount: number
	overdueCount: number
	returnedCount: number
	reviewCount: number
	acceptedCount: number
	homeworkTotal: number
	attendancePercent: number
	presentCount: number
	pastCount: number
	upcomingCount: number
	attendanceTrendLabels: string[]
	attendanceTrendValues: number[]
	nearestDeadline: string | null
}

function formatRuDate(value: string): string {
	const [year, month, day] = value.split('-')
	if (!year || !month || !day) return value
	return `${day}.${month}.${year}`
}

export function StudentLessonsStats({
	filter,
	onFilterChange,
	todoCount,
	overdueCount,
	returnedCount,
	reviewCount,
	acceptedCount,
	homeworkTotal,
	attendancePercent,
	presentCount,
	pastCount,
	upcomingCount,
	attendanceTrendLabels,
	attendanceTrendValues,
	nearestDeadline,
}: StudentLessonsStatsProps) {
	const needAction = todoCount + overdueCount + returnedCount
	const doneCount = reviewCount + acceptedCount

	const areaOption: EChartsOption = {
		color: ['#7c4dff'],
		grid: { left: 8, right: 8, top: 16, bottom: 20 },
		tooltip: {
			trigger: 'axis',
			formatter: (params: unknown) => {
				const items = params as Array<{ axisValue: string; data: number }>
				const point = items[0]
				if (!point) return ''
				return `${point.axisValue}<br/>${point.data === 1 ? 'Был' : 'Пропуск'}`
			},
		},
		xAxis: {
			type: 'category',
			boundaryGap: false,
			data: attendanceTrendLabels,
			axisLabel: { show: false },
			axisLine: { show: false },
			axisTick: { show: false },
		},
		yAxis: {
			type: 'value',
			min: 0,
			max: 1,
			interval: 1,
			axisLabel: { show: false },
			splitLine: { show: false },
		},
		series: [
			{
				type: 'line',
				smooth: true,
				symbol: 'none',
				lineStyle: { width: 2 },
				areaStyle: {
					color: {
						type: 'linear',
						x: 0,
						y: 0,
						x2: 0,
						y2: 1,
						colorStops: [
							{ offset: 0, color: 'rgba(124, 77, 255, 0.35)' },
							{ offset: 1, color: 'rgba(124, 77, 255, 0.02)' },
						],
					},
				},
				data: attendanceTrendValues,
			},
		],
	}

	const filters: Array<{
		key: Exclude<LessonsHwFilter, 'all'>
		label: string
		value: number
		hint: string
		tone: string
	}> = [
		{
			key: 'todo',
			label: 'Нужно сдать',
			value: todoCount,
			hint: 'Ещё не отправлено',
			tone: styles.filterTodo,
		},
		{
			key: 'overdue',
			label: 'Просрочено',
			value: overdueCount,
			hint: 'Дедлайн уже прошёл',
			tone: styles.filterOverdue,
		},
		{
			key: 'returned',
			label: 'Вернули',
			value: returnedCount,
			hint: 'Нужна доработка',
			tone: styles.filterReturned,
		},
		{
			key: 'done',
			label: 'Отправлено',
			value: doneCount,
			hint: 'На проверке или уже проверено',
			tone: styles.filterDone,
		},
	]

	return (
		<aside className={styles.aside}>
			<article className={styles.reminder}>
				<p className={styles.reminderEyebrow}>Домашние задания</p>
				<h2 className={styles.reminderTitle}>
					{needAction > 0
						? `${needAction} ждут действия`
						: homeworkTotal > 0
							? 'Всё сдано'
							: 'ДЗ пока нет'}
				</h2>
				<p className={styles.reminderText}>
					{homeworkTotal > 0
						? `Всего заданий: ${homeworkTotal}`
						: 'Когда появятся ДЗ, статусы будут здесь'}
				</p>
				{nearestDeadline ? (
					<p className={styles.reminderDeadline}>
						<DeadlineIcon size={14} />
						Ближайший дедлайн · {formatRuDate(nearestDeadline)}
					</p>
				) : null}
			</article>

			<nav className={styles.filterList} aria-label='Фильтр по статусу ДЗ'>
				{filters.map(item => {
					const isActive = filter === item.key

					return (
						<button
							key={item.key}
							type='button'
							className={[
								styles.filterRow,
								item.tone,
								isActive ? styles.filterRowActive : '',
							]
								.filter(Boolean)
								.join(' ')}
							aria-pressed={isActive}
							onClick={() => onFilterChange(item.key)}
						>
							<span className={styles.filterValue}>{item.value}</span>
							<span className={styles.filterMeta}>
								<span className={styles.filterLabel}>{item.label}</span>
								<span className={styles.filterHint}>{item.hint}</span>
							</span>
						</button>
					)
				})}
			</nav>

			<article className={styles.attendanceCard}>
				<p className={styles.attendanceEyebrow}>Посещаемость</p>
				<p className={styles.attendanceValue}>{attendancePercent}%</p>
				<p className={styles.attendanceText}>
					Был на {presentCount} из {pastCount} · впереди {upcomingCount}
				</p>
				{attendanceTrendLabels.length > 0 ? (
					<Chart option={areaOption} height={110} />
				) : null}
			</article>
		</aside>
	)
}
