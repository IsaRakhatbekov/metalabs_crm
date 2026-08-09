/** Порядковый месяц обучения студента (1 = месяц поступления). Для публичной витрины. */
export function calcMonthsOfStudy(enrolledAt: string, today = new Date()): number {
	const start = new Date(enrolledAt)
	let months =
		(today.getFullYear() - start.getFullYear()) * 12 +
		(today.getMonth() - start.getMonth())
	if (today.getDate() < start.getDate()) months -= 1
	return Math.max(1, months + 1)
}
