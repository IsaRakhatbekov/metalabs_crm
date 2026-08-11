import type { Theme } from './useTheme'

/** Цвета для inline-стилей ECharts — canvas не читает CSS var, дублируем значения из globals.css. */
export const CHART_COLORS = {
	light: {
		text: '#1a1d26',
		textSecondary: '#6b7280',
		textMuted: '#9ca3af',
		border: '#e8eaf0',
		surface: '#ffffff',
		surfaceMuted: '#f3f4f8',
		notPlanned: '#d8dbe6',
		primary: '#7c4dff',
		primarySoft: '#9b7bff',
		danger: '#ef4444',
	},
	dark: {
		text: '#e8e9ee',
		textSecondary: '#a3a7b7',
		textMuted: '#767b8c',
		border: '#2a2d3a',
		surface: '#171922',
		surfaceMuted: '#1f212c',
		notPlanned: '#3a3e4d',
		primary: '#9b7bff',
		primarySoft: '#7c4dff',
		danger: '#f87171',
	},
} satisfies Record<Theme, Record<string, string>>
