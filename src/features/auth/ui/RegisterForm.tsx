'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import type { EnrollmentFormat } from '@/entities/student'
import { Button } from '@/shared/ui/Button'
import { PlusIcon } from '@/shared/ui/icons'
import { Input } from '@/shared/ui/Input'
import { Select } from '@/shared/ui/Select'
import { registerStudentAction } from '../api/authActions'
import styles from './AuthForm.module.scss'

const ENROLLMENT_FORMAT_OPTIONS = [
	{ value: 'offline', label: 'Оффлайн' },
	{ value: 'online', label: 'Онлайн' },
]

export function RegisterForm() {
	const router = useRouter()
	const [isPending, startTransition] = useTransition()
	const [fullName, setFullName] = useState('')
	const [phone, setPhone] = useState('')
	const [login, setLogin] = useState('')
	const [password, setPassword] = useState('')
	const [groupCode, setGroupCode] = useState('')
	const [enrollmentFormat, setEnrollmentFormat] =
		useState<EnrollmentFormat>('offline')
	const [error, setError] = useState('')

	const handleSubmit = (event: React.FormEvent) => {
		event.preventDefault()
		setError('')

		startTransition(async () => {
			const result = await registerStudentAction({
				fullName,
				phone,
				login,
				password,
				groupCode,
				enrollmentFormat,
			})

			if (!result.ok) {
				setError(result.error)
				return
			}

			router.replace(result.redirectTo)
			router.refresh()
		})
	}

	return (
		<form className={styles.form} onSubmit={handleSubmit}>
			<h1 className={styles.title}>Регистрация</h1>

			<Input
				label='ФИО'
				name='fullName'
				value={fullName}
				onChange={event => setFullName(event.target.value)}
				disabled={isPending}
			/>
			<Input
				label='Телефон'
				name='phone'
				type='tel'
				value={phone}
				onChange={event => setPhone(event.target.value)}
				disabled={isPending}
			/>
			<Input
				label='Код группы'
				name='groupCode'
				value={groupCode}
				onChange={event => setGroupCode(event.target.value.toUpperCase())}
				disabled={isPending}
				autoComplete='off'
			/>
			<Select
				label='Формат обучения'
				name='enrollmentFormat'
				value={enrollmentFormat}
				options={ENROLLMENT_FORMAT_OPTIONS}
				onChange={value => setEnrollmentFormat(value as EnrollmentFormat)}
				disabled={isPending}
			/>
			<Input
				label='Логин'
				name='login'
				autoComplete='username'
				value={login}
				onChange={event => setLogin(event.target.value)}
				disabled={isPending}
			/>
			<Input
				label='Пароль'
				name='password'
				type='password'
				autoComplete='new-password'
				value={password}
				onChange={event => setPassword(event.target.value)}
				disabled={isPending}
			/>

			{error ? <p className={styles.error}>{error}</p> : null}

			<Button type='submit' disabled={isPending} className={styles.submit}>
				{isPending ? (
					'Отправка…'
				) : (
					<>
						Создать аккаунт
						<PlusIcon size={16} />
					</>
				)}
			</Button>

			<p className={styles.footer}>
				Уже есть аккаунт? <Link href='/login'>Войти</Link>
			</p>
		</form>
	)
}
