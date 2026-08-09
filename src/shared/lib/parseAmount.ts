/** Строку суммы ("15 000", "15,000") в число. null — не число или не больше 0. */
export function parseAmount(raw: string): number | null {
	const value = Number(raw.replace(/\s/g, '').replace(',', '.'))
	if (!Number.isFinite(value) || value <= 0) return null
	return value
}
