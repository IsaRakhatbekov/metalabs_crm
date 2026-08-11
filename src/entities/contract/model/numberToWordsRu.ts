/**
 * Число → пропись на русском, для суммы в договоре («15000» → «пятнадцать тысяч»).
 * Без слова «сом» — в шаблоне договора оно уже стоит отдельным словом сразу после
 * скобок («... (пятнадцать тысяч) сом»), дублировать его здесь не нужно.
 */

const ONES_MALE = [
	'', 'один', 'два', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять',
	'десять', 'одиннадцать', 'двенадцать', 'тринадцать', 'четырнадцать', 'пятнадцать',
	'шестнадцать', 'семнадцать', 'восемнадцать', 'девятнадцать',
]
const ONES_FEMALE = [...ONES_MALE]
ONES_FEMALE[1] = 'одна'
ONES_FEMALE[2] = 'две'

const TENS = [
	'', '', 'двадцать', 'тридцать', 'сорок', 'пятьдесят',
	'шестьдесят', 'семьдесят', 'восемьдесят', 'девяносто',
]

const HUNDREDS = [
	'', 'сто', 'двести', 'триста', 'четыреста', 'пятьсот',
	'шестьсот', 'семьсот', 'восемьсот', 'девятьсот',
]

type Scale = { one: string; few: string; many: string; female?: boolean }

const THOUSAND: Scale = { one: 'тысяча', few: 'тысячи', many: 'тысяч', female: true }
const MILLION: Scale = { one: 'миллион', few: 'миллиона', many: 'миллионов' }

function pluralForm(n: number, scale: Scale): string {
	const rem100 = n % 100
	const rem10 = n % 10
	if (rem100 >= 11 && rem100 <= 14) return scale.many
	if (rem10 === 1) return scale.one
	if (rem10 >= 2 && rem10 <= 4) return scale.few
	return scale.many
}

function tripleToWords(n: number, female: boolean): string[] {
	const words: string[] = []
	const h = Math.floor(n / 100)
	const rem = n % 100
	if (h) words.push(HUNDREDS[h])

	if (rem >= 10 && rem <= 19) {
		words.push((female ? ONES_FEMALE : ONES_MALE)[rem])
	} else {
		const t = Math.floor(rem / 10)
		const o = rem % 10
		if (t) words.push(TENS[t])
		if (o) words.push((female ? ONES_FEMALE : ONES_MALE)[o])
	}

	return words
}

export function numberToWordsRu(amount: number): string {
	const value = Math.round(amount)
	if (value === 0) return 'ноль'

	const millions = Math.floor(value / 1_000_000)
	const thousands = Math.floor((value % 1_000_000) / 1000)
	const rest = value % 1000

	const parts: string[] = []

	if (millions) {
		parts.push(...tripleToWords(millions, false), pluralForm(millions, MILLION))
	}
	if (thousands) {
		parts.push(...tripleToWords(thousands, true), pluralForm(thousands, THOUSAND))
	}
	if (rest) {
		parts.push(...tripleToWords(rest, false))
	}

	return parts.join(' ')
}
