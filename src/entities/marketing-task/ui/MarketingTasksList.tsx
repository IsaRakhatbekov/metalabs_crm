'use client'

/** Список задач менеджера для СММ — с кнопкой «Выполнено», если completable. */

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/shared/ui/Button'
import { completeMarketingTaskAction } from '../api/completeMarketingTaskAction'
import type { MarketingTaskFull } from '../model/types'
import styles from './MarketingTasksList.module.scss'

function formatRuDate(value: string): string {
	const date = new Date(value)
	if (Number.isNaN(date.getTime())) return value
	return date.toLocaleDateString('ru-RU')
}

type MarketingTasksListProps = {
	tasks: MarketingTaskFull[]
	/** true — рендерит кнопку «Выполнено» (кабинет СММ). */
	completable?: boolean
}

export function MarketingTasksList({ tasks, completable = false }: MarketingTasksListProps) {
	const router = useRouter()
	const [isPending, startTransition] = useTransition()
	const [pendingId, setPendingId] = useState<string | null>(null)

	if (tasks.length === 0) {
		return <p className={styles.empty}>Задач пока нет</p>
	}

	const handleComplete = (taskId: string) => {
		setPendingId(taskId)
		startTransition(async () => {
			await completeMarketingTaskAction(taskId)
			setPendingId(null)
			router.refresh()
		})
	}

	return (
		<div className={styles.list}>
			{tasks.map(task => {
				const isDone = task.status === 'done'
				return (
					<div
						key={task.id}
						className={[styles.card, isDone ? styles.cardDone : ''].filter(Boolean).join(' ')}
					>
						<div className={styles.main}>
							<span
								className={[styles.title, isDone ? styles.titleDone : ''].filter(Boolean).join(' ')}
							>
								{task.title}
							</span>
							{task.description ? (
								<span className={styles.description}>{task.description}</span>
							) : null}
							<span className={styles.meta}>
								от {task.createdByName} · {formatRuDate(task.createdAt)}
							</span>
						</div>
						{isDone ? (
							<span className={styles.badge}>Выполнено</span>
						) : completable ? (
							<Button
								type='button'
								variant='secondary'
								onClick={() => handleComplete(task.id)}
								disabled={isPending && pendingId === task.id}
							>
								{isPending && pendingId === task.id ? 'Сохранение…' : 'Выполнено'}
							</Button>
						) : null}
					</div>
				)
			})}
		</div>
	)
}
