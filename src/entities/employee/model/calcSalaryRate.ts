/** Ставка за единицу работы — за урок (salaryType='lesson') или за день (salaryType='workday'). */

/** Среднее число недель в месяце (52 недели / 12 месяцев). */
const WEEKS_PER_MONTH = 52 / 12

/**
 * Ставка за один урок = оклад ÷ уроков в месяц.
 * Уроков в месяц = сумма уроков в неделю по всем факт. группам сотрудника × недель в месяце.
 */
export function calcLessonRate(
	salary: number | null,
	weeklyLessonsCount: number,
): number {
	if (!salary || weeklyLessonsCount <= 0) return 0
	const lessonsPerMonth = weeklyLessonsCount * WEEKS_PER_MONTH
	return lessonsPerMonth > 0 ? salary / lessonsPerMonth : 0
}

/** Ставка за один рабочий день = оклад ÷ норма рабочих дней в месяц. */
export function calcDayRate(
	salary: number | null,
	workNormDays: number | null,
): number {
	if (!salary || !workNormDays || workNormDays <= 0) return 0
	return salary / workNormDays
}
