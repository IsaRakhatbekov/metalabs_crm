'use client'

/** Менеджер создаёт событие: выезд, презентация проектов, урок со спикером и т.п. */

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Button } from '@/shared/ui/Button'
import { DateField } from '@/shared/ui/DateField'
import { Input } from '@/shared/ui/Input'
import { Select } from '@/shared/ui/Select'
import { Textarea } from '@/shared/ui/Textarea'
import { createMarketingEventAction } from '../api/createMarketingEventAction'
import { MARKETING_EVENT_TYPE_LABEL, type MarketingEventType } from '../model/types'
import styles from './MarketingEventForm.module.scss'

const TYPE_OPTIONS = Object.entries(MARKETING_EVENT_TYPE_LABEL).map(([value, label]) => ({
	value,
	label,
}))

type MarketingEventFormProps = {
	speakers: { id: string; fullName: string }[]
	groups: { id: string; name: string }[]
	/** Вызывается после успешного сохранения — закрыть модалку и т.п. */
	onSuccess?: () => void
}

export function MarketingEventForm({ speakers, groups, onSuccess }: MarketingEventFormProps) {
	const router = useRouter()
	const [title, setTitle] = useState('')
	const [type, setType] = useState<MarketingEventType>('trip')
	const [date, setDate] = useState('')
	const [time, setTime] = useState('')
	const [location, setLocation] = useState('')
	const [speakerId, setSpeakerId] = useState('')
	const [speakerExtraPay, setSpeakerExtraPay] = useState('')
	const [groupId, setGroupId] = useState('')
	const [description, setDescription] = useState('')
	const [isSubmitting, setIsSubmitting] = useState(false)
	const [error, setError] = useState('')

	const speakerOptions = speakers.map(speaker => ({ value: speaker.id, label: speaker.fullName }))
	const groupOptions = groups.map(group => ({ value: group.id, label: group.name }))

	const resetForm = () => {
		setTitle('')
		setDate('')
		setTime('')
		setLocation('')
		setSpeakerId('')
		setSpeakerExtraPay('')
		setGroupId('')
		setDescription('')
	}

	const handleSubmit = (event: React.FormEvent) => {
		event.preventDefault()
		if (!title.trim() || !date) {
			setError('Укажите название и дату')
			return
		}

		setError('')
		setIsSubmitting(true)
		;(async () => {
			const result = await createMarketingEventAction({
				title,
				type,
				date,
				time: time || null,
				location,
				speakerId: speakerId || null,
				speakerExtraPay: speakerExtraPay ? Number(speakerExtraPay) : null,
				groupId: groupId || null,
				description,
			})
			setIsSubmitting(false)

			if (!result.ok) {
				setError(result.error)
				return
			}

			resetForm()
			router.refresh()
			onSuccess?.()
		})()
	}

	return (
		<form className={styles.form} onSubmit={handleSubmit}>
			<Input
				label='Название'
				value={title}
				onChange={event => setTitle(event.target.value)}
				disabled={isSubmitting}
			/>

			<Select
				label='Тип'
				options={TYPE_OPTIONS}
				value={type}
				onChange={value => setType(value as MarketingEventType)}
				disabled={isSubmitting}
			/>

			<DateField label='Дата' value={date} onChange={setDate} />

			<Input
				label='Время (необязательно)'
				placeholder='14:00'
				value={time}
				onChange={event => setTime(event.target.value)}
				disabled={isSubmitting}
			/>

			<Input
				label='Где'
				value={location}
				onChange={event => setLocation(event.target.value)}
				disabled={isSubmitting}
			/>

			<Select
				label='Спикер (необязательно)'
				options={speakerOptions}
				value={speakerId}
				onChange={setSpeakerId}
				placeholder='Не назначен'
				disabled={isSubmitting}
			/>

			<Input
				label='Доп. оплата спикеру (необязательно)'
				type='text'
				inputMode='numeric'
				value={speakerExtraPay}
				onChange={event =>
					setSpeakerExtraPay(event.target.value.replace(/\D/g, ''))
				}
				disabled={isSubmitting}
			/>

			<Select
				label='Группа (необязательно)'
				options={groupOptions}
				value={groupId}
				onChange={setGroupId}
				placeholder='Не привязано к группе'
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
				{isSubmitting ? 'Сохранение…' : 'Сохранить'}
			</Button>
		</form>
	)
}
