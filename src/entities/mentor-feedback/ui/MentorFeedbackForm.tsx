'use client'

/** Форма студента: анонимный отзыв про ментора/саппорта своей группы. */

import { useState } from 'react'
import { Button } from '@/shared/ui/Button'
import { Select } from '@/shared/ui/Select'
import { Textarea } from '@/shared/ui/Textarea'
import { submitMentorFeedbackAction } from '../api/submitMentorFeedbackAction'
import { MENTOR_FEEDBACK_CATEGORY_LABEL, type MentorFeedbackCategory } from '../model/types'
import styles from './MentorFeedbackForm.module.scss'

const CATEGORY_OPTIONS = Object.entries(MENTOR_FEEDBACK_CATEGORY_LABEL).map(
	([value, label]) => ({ value, label }),
)

type MentorFeedbackFormProps = {
	mentorName: string
	supportName: string
}

export function MentorFeedbackForm({ mentorName, supportName }: MentorFeedbackFormProps) {
	const [targetRole, setTargetRole] = useState('')
	const [category, setCategory] = useState('')
	const [comment, setComment] = useState('')
	const [isSubmitting, setIsSubmitting] = useState(false)
	const [error, setError] = useState('')
	const [success, setSuccess] = useState(false)

	const targetOptions = [
		{ value: 'mentor', label: `Ментор — ${mentorName}` },
		{ value: 'support', label: `Саппорт — ${supportName}` },
	]

	const handleSubmit = (event: React.FormEvent) => {
		event.preventDefault()
		if (!targetRole || !category) {
			setError('Выберите, о ком отзыв, и причину')
			return
		}

		setError('')
		setSuccess(false)
		setIsSubmitting(true)
		;(async () => {
			const result = await submitMentorFeedbackAction({
				targetRole: targetRole as 'mentor' | 'support',
				category: category as MentorFeedbackCategory,
				comment,
			})
			setIsSubmitting(false)

			if (!result.ok) {
				setError(result.error)
				return
			}

			setTargetRole('')
			setCategory('')
			setComment('')
			setSuccess(true)
		})()
	}

	return (
		<form className={styles.form} onSubmit={handleSubmit}>
			<p className={styles.hint}>
				Отзыв анонимный — менеджер и директор видят только группу, причину и
				комментарий, без вашего имени.
			</p>

			<Select
				label='О ком отзыв'
				options={targetOptions}
				value={targetRole}
				onChange={setTargetRole}
				placeholder='Выберите'
				disabled={isSubmitting}
			/>

			<Select
				label='Причина'
				options={CATEGORY_OPTIONS}
				value={category}
				onChange={setCategory}
				placeholder='Выберите причину'
				disabled={isSubmitting}
			/>

			<Textarea
				label='Комментарий (необязательно)'
				value={comment}
				onChange={event => setComment(event.target.value)}
				disabled={isSubmitting}
				rows={4}
				placeholder='Расскажите подробнее, если хотите'
			/>

			{error ? <p className={styles.error}>{error}</p> : null}
			{success ? <p className={styles.success}>Отзыв отправлен, спасибо!</p> : null}

			<Button type='submit' disabled={isSubmitting}>
				{isSubmitting ? 'Отправка…' : 'Отправить'}
			</Button>
		</form>
	)
}
