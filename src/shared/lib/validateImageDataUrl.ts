/** Проверка, что строка — data URL картинки допустимого размера (защита API в обход формы). */

const IMAGE_DATA_URL_PATTERN = /^data:image\/(png|jpeg|jpg|webp|gif);base64,/

export function validateImageDataUrl(value: string, maxLength: number): boolean {
	if (!IMAGE_DATA_URL_PATTERN.test(value)) return false
	if (value.length > maxLength) return false
	return true
}
