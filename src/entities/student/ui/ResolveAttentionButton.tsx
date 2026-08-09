'use client'

/** Кнопка «Отметить решённым» — сотрудник созвонился со студентом по поводу пропусков подряд. */

import { useRouter } from 'next/navigation'
import { type MouseEvent, useState, useTransition } from 'react'
import { Button } from '@/shared/ui/Button'
import { resolveAttentionAction } from '../api/resolveAttentionAction'
import styles from './ResolveAttentionButton.module.scss'

type ResolveAttentionButtonProps = {
	studentId: string
}

export function ResolveAttentionButton({ studentId }: ResolveAttentionButtonProps) {
	const router = useRouter()
	const [isPending, startTransition] = useTransition()
	const [error, setError] = useState('')

	const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
		event.preventDefault()
		event.stopPropagation()
		setError('')
		startTransition(async () => {
			const result = await resolveAttentionAction(studentId)
			if (!result.ok) {
				setError(result.error)
				return
			}
			router.refresh()
		})
	}

	return (
		<div className={styles.root}>
			<Button
				variant='secondary'
				className={styles.button}
				onClick={handleClick}
				disabled={isPending}
			>
				{isPending ? 'Сохранение…' : 'Отметить решённым'}
			</Button>
			{error ? <p className={styles.error}>{error}</p> : null}
		</div>
	)
}
