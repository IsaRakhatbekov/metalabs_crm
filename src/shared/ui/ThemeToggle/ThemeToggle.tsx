'use client'

import { useState } from 'react'
import { MoonIcon, SunIcon } from '@/shared/ui/icons'
import styles from './ThemeToggle.module.scss'

export const THEME_STORAGE_KEY = 'metalabs-theme'

type Theme = 'light' | 'dark'

/** На сервере темы не знаем — используем 'light' как безопасный дефолт. */
function readCurrentTheme(): Theme {
	if (typeof document === 'undefined') return 'light'

	const stored = document.documentElement.dataset.theme
	if (stored === 'dark' || stored === 'light') return stored

	const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
	return prefersDark ? 'dark' : 'light'
}

export function ThemeToggle() {
	const [theme, setTheme] = useState<Theme>(readCurrentTheme)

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
			suppressHydrationWarning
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
