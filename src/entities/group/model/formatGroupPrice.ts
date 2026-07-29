/** Формат ежемесячной оплаты группы. */

export function formatGroupPrice(amount: number | null | undefined): string {
	if (amount == null) return '—'
	return `${amount.toLocaleString('ru-RU')} сом / мес`
}
