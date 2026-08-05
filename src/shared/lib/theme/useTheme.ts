'use client'

/**
 * Живая подписка на тему (light/dark). Нужна там, где цвет нельзя взять через CSS var —
 * в основном для inline-стилей ECharts (canvas/SVG, не читает CSS custom properties).
 * Источник истины — ThemeToggle: пишет data-theme на <html> + localStorage, слушаем
 * через MutationObserver (без общего React-контекста под тему, чтобы не тащить провайдер
 * по всему дереву ради одного атрибута).
 */

import { useEffect, useState } from 'react'

export type Theme = 'light' | 'dark'

function readTheme(): Theme {
	const explicit = document.documentElement.dataset.theme
	if (explicit === 'dark' || explicit === 'light') return explicit

	return window.matchMedia('(prefers-color-scheme: dark)').matches
		? 'dark'
		: 'light'
}

export function useTheme(): Theme {
	/** 'light' первым рендером — как на сервере, иначе гидратация ловит расхождение (см. ThemeToggle). */
	const [theme, setTheme] = useState<Theme>('light')

	useEffect(() => {
		const update = () => setTheme(readTheme())
		update()

		const observer = new MutationObserver(update)
		observer.observe(document.documentElement, {
			attributes: true,
			attributeFilter: ['data-theme'],
		})

		const media = window.matchMedia('(prefers-color-scheme: dark)')
		media.addEventListener('change', update)

		return () => {
			observer.disconnect()
			media.removeEventListener('change', update)
		}
	}, [])

	return theme
}
