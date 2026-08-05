'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import type { StudentFull } from '@/entities/student'
import { Button } from '@/shared/ui/Button'
import { Input } from '@/shared/ui/Input'
import { updateMyProfileAction } from './updateMyProfileAction'
import styles from './page.module.scss'

type StudentSettingsFormProps = {
	student: StudentFull
}

export function StudentSettingsForm({ student }: StudentSettingsFormProps) {
	const router = useRouter()
	const [isPending, startTransition] = useTransition()
	const [fullName, setFullName] = useState(student.fullName)
	const [phone, setPhone] = useState(student.phone)
	const [gmail, setGmail] = useState(student.gmail)
	const [parentName, setParentName] = useState(student.parentContacts.name)
	const [parentPhone, setParentPhone] = useState(student.parentContacts.phone)
	const [error, setError] = useState<string | null>(null)
	const [success, setSuccess] = useState(false)

	const handleSubmit = () => {
		setError(null)
		setSuccess(false)

		startTransition(async () => {
			const result = await updateMyProfileAction({
				fullName,
				phone,
				gmail,
				parentName,
				parentPhone,
			})

			if (!result.ok) {
				setError(result.error)
				return
			}

			setSuccess(true)
			router.refresh()
		})
	}

	return (
		<form
			className={styles.form}
			onSubmit={event => {
				event.preventDefault()
				handleSubmit()
			}}
		>
			<section className={styles.section}>
				<h2 className={styles.sectionTitle}>Мои данные</h2>
				<div className={styles.formRow}>
					<Input
						label='ФИО'
						value={fullName}
						onChange={event => setFullName(event.target.value)}
						disabled={isPending}
					/>
					<Input
						label='Телефон'
						value={phone}
						onChange={event => setPhone(event.target.value)}
						disabled={isPending}
					/>
				</div>
				<Input
					label='Email'
					type='email'
					value={gmail}
					onChange={event => setGmail(event.target.value)}
					disabled={isPending}
				/>
			</section>

			<section className={styles.section}>
				<h2 className={styles.sectionTitle}>Родитель</h2>
				<div className={styles.formRow}>
					<Input
						label='Имя родителя'
						value={parentName}
						onChange={event => setParentName(event.target.value)}
						disabled={isPending}
					/>
					<Input
						label='Телефон родителя'
						value={parentPhone}
						onChange={event => setParentPhone(event.target.value)}
						disabled={isPending}
					/>
				</div>
			</section>

			{error ? <p className={styles.error}>{error}</p> : null}
			{success ? <p className={styles.success}>Сохранено</p> : null}

			<div className={styles.formActions}>
				<Button type='submit' disabled={isPending}>
					{isPending ? 'Сохранение…' : 'Сохранить'}
				</Button>
			</div>
		</form>
	)
}
