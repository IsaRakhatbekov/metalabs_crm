'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import type { StaffApplicationRole } from '@/entities/staff-application'
import { Button } from '@/shared/ui/Button'
import { Input } from '@/shared/ui/Input'
import { Select } from '@/shared/ui/Select'
import {
	registerStaffAction,
	registerStudentAction,
} from '../api/authActions'
import styles from './AuthForm.module.scss'

type RegisterMode = 'student' | 'staff'

const STAFF_ROLE_OPTIONS = [
	{ value: 'mentor', label: 'Ментор' },
	{ value: 'support', label: 'Саппорт' },
]

export function RegisterForm() {
	const router = useRouter()
	const [isPending, startTransition] = useTransition()
	const [mode, setMode] = useState<RegisterMode>('student')
	const [fullName, setFullName] = useState('')
	const [phone, setPhone] = useState('')
	const [login, setLogin] = useState('')
	const [password, setPassword] = useState('')
	const [staffRole, setStaffRole] = useState('mentor')
	const [error, setError] = useState('')
	const [success, setSuccess] = useState('')

	const handleSubmit = (event: React.FormEvent) => {
		event.preventDefault()
		setError('')
		setSuccess('')

		startTransition(async () => {
			if (mode === 'student') {
				const result = await registerStudentAction({
					fullName,
					phone,
					login,
					password,
				})

				if (!result.ok) {
					setError(result.error)
					return
				}

				router.replace(result.redirectTo)
				router.refresh()
				return
			}

			const result = await registerStaffAction({
				fullName,
				phone,
				login,
				password,
				role: staffRole as StaffApplicationRole,
			})

			if (!result.ok) {
				setError(result.error)
				return
			}

			setSuccess(result.message)
			setFullName('')
			setPhone('')
			setLogin('')
			setPassword('')
		})
	}

	return (
		<form className={styles.form} onSubmit={handleSubmit}>
			<h1 className={styles.title}>Регистрация</h1>

			<div className={styles.tabs} role='tablist'>
				<button
					type='button'
					role='tab'
					aria-selected={mode === 'student'}
					className={[
						styles.tab,
						mode === 'student' ? styles.tabActive : '',
					]
						.filter(Boolean)
						.join(' ')}
					onClick={() => {
						setMode('student')
						setError('')
						setSuccess('')
					}}
					disabled={isPending}
				>
					Студент
				</button>
				<button
					type='button'
					role='tab'
					aria-selected={mode === 'staff'}
					className={[styles.tab, mode === 'staff' ? styles.tabActive : '']
						.filter(Boolean)
						.join(' ')}
					onClick={() => {
						setMode('staff')
						setError('')
						setSuccess('')
					}}
					disabled={isPending}
				>
					Ментор / саппорт
				</button>
			</div>

			{mode === 'staff' ? (
				<p className={styles.hint}>
					Заявка уходит на проверку. Войти можно после одобрения.
				</p>
			) : null}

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
			{mode === 'staff' ? (
				<Select
					label='Роль'
					name='role'
					value={staffRole}
					onChange={setStaffRole}
					options={STAFF_ROLE_OPTIONS}
					disabled={isPending}
				/>
			) : null}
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
			{success ? <p className={styles.success}>{success}</p> : null}

			<Button type='submit' disabled={isPending} className={styles.submit}>
				{isPending
					? 'Отправка…'
					: mode === 'student'
						? 'Создать аккаунт'
						: 'Отправить заявку'}
			</Button>

			<p className={styles.footer}>
				Уже есть аккаунт? <Link href='/login'>Войти</Link>
			</p>
		</form>
	)
}
