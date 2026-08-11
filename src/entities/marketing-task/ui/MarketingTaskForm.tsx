'use client'

/** Менеджер ставит задачу СММ-специалисту. */

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Button } from '@/shared/ui/Button'
import { Input } from '@/shared/ui/Input'
import { Textarea } from '@/shared/ui/Textarea'
import { createMarketingTaskAction } from '../api/createMarketingTaskAction'
import styles from './MarketingTaskForm.module.scss'

type MarketingTaskFormProps = {
	/** Вызывается после успешного сохранения — закрыть модалку и т.п. */
	onSuccess?: () => void
}

export function MarketingTaskForm({ onSuccess }: MarketingTaskFormProps = {}) {
	const router = useRouter()
	const [title, setTitle] = useState('')
	const [description, setDescription] = useState('')
	const [isSubmitting, setIsSubmitting] = useState(false)
	const [error, setError] = useState('')

	const handleSubmit = (event: React.FormEvent) => {
		event.preventDefault()
		if (!title.trim()) {
			setError('Укажите название задачи')
			return
		}

		setError('')
		setIsSubmitting(true)
		;(async () => {
			const result = await createMarketingTaskAction(title, description)
			setIsSubmitting(false)

			if (!result.ok) {
				setError(result.error)
				return
			}

			setTitle('')
			setDescription('')
			router.refresh()
			onSuccess?.()
		})()
	}

	return (
		<form className={styles.form} onSubmit={handleSubmit}>
			<Input
				label='Название задачи'
				placeholder='Обновить актуальное в Instagram'
				value={title}
				onChange={event => setTitle(event.target.value)}
				disabled={isSubmitting}
			/>
			<Textarea
				label='Описание (необязательно)'
				value={description}
				onChange={event => setDescription(event.target.value)}
				disabled={isSubmitting}
				rows={3}
			/>

			{error ? <p className={styles.error}>{error}</p> : null}

			<Button type='submit' disabled={isSubmitting}>
				{isSubmitting ? 'Сохранение…' : 'Поставить задачу'}
			</Button>
		</form>
	)
}
