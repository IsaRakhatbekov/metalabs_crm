'use client'

import { useEffect, useState } from 'react'
import { MoonIcon, SunIcon } from '@/shared/ui/icons'
import styles from './ThemeToggle.module.scss'

export const THEME_STORAGE_KEY = 'metalabs-theme'

type Theme = 'light' | 'dark'

function readCurrentTheme(): Theme {
	const stored = document.documentElement.dataset.theme
	if (stored === 'dark' || stored === 'light') return stored

	const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
	return prefersDark ? 'dark' : 'light'
}

export function ThemeToggle() {
	/**
	 * Первый рендер всегда 'light' — так же, как на сервере (там document
	 * недоступен), иначе React ловит расхождение SSR/клиент и валит всё
	 * поддерево (см. память: React error #418 на каждой странице).
	 * Реальную тему подтягиваем после маунта — inline-скрипт в layout.tsx
	 * уже поставил правильный data-theme на <html>, так что сама тема
	 * визуально не мигает, мигает только подпись/иконка этой кнопки.
	 */
	const [theme, setTheme] = useState<Theme>('light')

	useEffect(() => {
		setTheme(readCurrentTheme())
	}, [])

	function toggle() {
		const next: Theme = theme === 'dark' ? 'light' : 'dark'
		setTheme(next)
		document.documentElement.dataset.theme = next
		window.localStorage.setItem(THEME_STORAGE_KEY, next)
	}

	return (
		<button
			type='button'
			className={styles.button}
			onClick={toggle}
			aria-label={
				theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'
			}
		>
			{theme === 'dark' ? (
				<SunIcon size={16} className={styles.icon} />
			) : (
				<MoonIcon size={16} className={styles.icon} />
			)}
			{theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
		</button>
	)
}
