'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { Button } from '@/shared/ui/Button'
import { Input } from '@/shared/ui/Input'
import { loginAction } from '../api/authActions'
import styles from './AuthForm.module.scss'

export function LoginForm() {
	const router = useRouter()
	const [isPending, startTransition] = useTransition()
	const [login, setLogin] = useState('')
	const [password, setPassword] = useState('')
	const [error, setError] = useState('')

	const handleSubmit = (event: React.FormEvent) => {
		event.preventDefault()
		setError('')

		startTransition(async () => {
			const result = await loginAction(login, password)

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
			<h1 className={styles.title}>Вход</h1>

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
				autoComplete='current-password'
				value={password}
				onChange={event => setPassword(event.target.value)}
				disabled={isPending}
			/>

			{error ? <p className={styles.error}>{error}</p> : null}

			<Button type='submit' disabled={isPending} className={styles.submit}>
				{isPending ? 'Вход…' : 'Войти'}
			</Button>

			<p className={styles.footer}>
				Нет аккаунта? <Link href='/register'>Регистрация</Link>
			</p>
		</form>
	)
}
