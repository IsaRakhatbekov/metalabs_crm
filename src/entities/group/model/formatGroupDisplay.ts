/** Подписи дней и дат для UI группы. */

export const GROUP_DAY_LABEL: Record<string, string> = {
	mon: 'Пн',
	tue: 'Вт',
	wed: 'Ср',
	thu: 'Чт',
	fri: 'Пт',
	sat: 'Сб',
	sun: 'Вс',
}

export function formatGroupDisplayDate(value: string): string {
	const [year, month, day] = value.split('-')
	if (!year || !month || !day) return value
	return `${day}.${month}.${year}`
}

export function formatGroupScheduleDays(days: string[]): string {
	return days.map(day => GROUP_DAY_LABEL[day] ?? day).join(', ')
}
