/** Проверка фото студента перед сохранением: только data URL картинки, разумный размер (защита API в обход формы). */

import { validateImageDataUrl } from '@/shared/lib/validateImageDataUrl'

const MAX_AVATAR_DATA_URL_LENGTH = 2_800_000

export function validateAvatarDataUrl(value: string): boolean {
	return validateImageDataUrl(value, MAX_AVATAR_DATA_URL_LENGTH)
}
