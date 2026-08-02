/**
 * Оценка ДЗ — три уровня (Отлично / Удовлетворительно / Плохо) вместо произвольного балла.
 * Балл остаётся числом 0..maxScore внутри модели (не переписываем весь процентный расчёт
 * в entities/homework и entities/group) — уровень маппится на фиксированный % от maxScore.
 */

export type GradeLevel = 'excellent' | 'satisfactory' | 'poor'

export const GRADE_LEVELS: readonly GradeLevel[] = [
	'excellent',
	'satisfactory',
	'poor',
]

export const GRADE_LEVEL_LABEL: Record<GradeLevel, string> = {
	excellent: 'Отлично',
	satisfactory: 'Удовлетворительно',
	poor: 'Плохо',
}

const GRADE_LEVEL_RATIO: Record<GradeLevel, number> = {
	excellent: 1,
	satisfactory: 0.6,
	poor: 0.2,
}

export function scoreForGradeLevel(level: GradeLevel, maxScore: number): number {
	return Math.round(maxScore * GRADE_LEVEL_RATIO[level])
}

/** Ближайший уровень для уже выставленного балла — чтобы подсветить нужную кнопку. */
export function gradeLevelForScore(
	score: number,
	maxScore: number,
): GradeLevel {
	if (maxScore <= 0) return 'poor'
	const ratio = score / maxScore
	if (ratio >= 0.8) return 'excellent'
	if (ratio >= 0.4) return 'satisfactory'
	return 'poor'
}
