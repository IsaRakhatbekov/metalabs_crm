/** Проверка фото паспорта перед сохранением/распознаванием: data URL картинки, разумный размер. */

import { validateImageDataUrl } from '@/shared/lib/validateImageDataUrl'

const MAX_PASSPORT_PHOTO_DATA_URL_LENGTH = 6_000_000

export function validatePassportPhotoDataUrl(value: string): boolean {
	return validateImageDataUrl(value, MAX_PASSPORT_PHOTO_DATA_URL_LENGTH)
}
