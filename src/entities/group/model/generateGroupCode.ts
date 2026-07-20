/** Генерирует короткий код приглашения в группу (без 0/O/1/I). */

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export function generateGroupCode(length = 6): string {
	let code = ''

	for (let i = 0; i < length; i += 1) {
		const index = Math.floor(Math.random() * CODE_ALPHABET.length)
		code += CODE_ALPHABET[index]
	}

	return code
}
