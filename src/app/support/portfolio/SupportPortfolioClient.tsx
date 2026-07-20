'use client'

/** Модерация портфолио: опубликовать или отклонить с причиной. */

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import {
	PortfolioCard,
	publishPortfolioAction,
	rejectPortfolioAction,
	type PortfolioFull,
} from '@/entities/portfolio'
import { Button } from '@/shared/ui/Button'
import { Input } from '@/shared/ui/Input'
import styles from './page.module.scss'

type PortfolioItem = {
	portfolio: PortfolioFull
	studentName?: string
	courseName?: string
}

type SupportPortfolioClientProps = {
	items: PortfolioItem[]
}

export function SupportPortfolioClient({ items }: SupportPortfolioClientProps) {
	const router = useRouter()
	const [isPending, startTransition] = useTransition()
	const [list, setList] = useState(items)
	const [rejectingId, setRejectingId] = useState<string | null>(null)
	const [reason, setReason] = useState('')
	const [error, setError] = useState('')

	const removeFromList = (id: string) => {
		setList(prev => prev.filter(item => item.portfolio.id !== id))
		setRejectingId(null)
		setReason('')
		setError('')
	}

	const handlePublish = (id: string) => {
		setError('')
		startTransition(async () => {
			try {
				const updated = await publishPortfolioAction(id)

				if (!updated) {
					setError('Не удалось опубликовать карточку')
					return
				}

				removeFromList(id)
				router.refresh()
			} catch {
				setError('Не удалось опубликовать карточку')
			}
		})
	}

	const handleReject = (id: string) => {
		const trimmed = reason.trim()

		if (!trimmed) {
			setError('Укажите причину отклонения')
			return
		}

		setError('')
		startTransition(async () => {
			try {
				const updated = await rejectPortfolioAction(id, { reason: trimmed })

				if (!updated) {
					setError('Не удалось отклонить карточку')
					return
				}

				removeFromList(id)
				router.refresh()
			} catch {
				setError('Не удалось отклонить карточку')
			}
		})
	}

	if (list.length === 0) {
		return <p className={styles.empty}>Нет карточек на модерации</p>
	}

	return (
		<>
			{error ? <p className={styles.error}>{error}</p> : null}

			<ul className={styles.list}>
				{list.map(item => {
					const { portfolio } = item
					const isRejecting = rejectingId === portfolio.id

					return (
						<li key={portfolio.id} className={styles.item}>
							<PortfolioCard
								portfolio={portfolio}
								showStatus
							/>

							<div className={styles.source}>
								{item.studentName ? (
									<p className={styles.sourceName}>{item.studentName}</p>
								) : null}
								{item.courseName ? (
									<p className={styles.sourceGroup}>{item.courseName}</p>
								) : null}
							</div>

							<div className={styles.actions}>
								<Button
									onClick={() => handlePublish(portfolio.id)}
									disabled={isPending || isRejecting}
								>
									Опубликовать
								</Button>
								<Button
									variant='secondary'
									onClick={() => {
										setError('')
										setReason('')
										setRejectingId(isRejecting ? null : portfolio.id)
									}}
									disabled={isPending}
								>
									{isRejecting ? 'Отмена' : 'Отклонить'}
								</Button>
							</div>

							{isRejecting ? (
								<div className={styles.rejectField}>
									<Input
										label='Причина отклонения'
										name={`reject-${portfolio.id}`}
										value={reason}
										onChange={event => setReason(event.target.value)}
										placeholder='Что нужно исправить'
										disabled={isPending}
									/>
									<Button
										variant='danger'
										onClick={() => handleReject(portfolio.id)}
										disabled={isPending}
									>
										{isPending ? 'Отклонение…' : 'Подтвердить отклонение'}
									</Button>
								</div>
							) : null}
						</li>
					)
				})}
			</ul>
		</>
	)
}
