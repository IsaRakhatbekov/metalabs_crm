/** Формат оклада сотрудника для таблиц. */

export function formatEmployeeSalary(amount: number | null | undefined): string {
	if (amount == null) return '—'
	return `${amount.toLocaleString('ru-RU')} сом`
}
