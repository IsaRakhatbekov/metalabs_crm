'use server'

/**
 * Распознавание документа студента через ИИ (Claude, тот же сервис, что уже настроен
 * для телеграм-бота). Принимает обе стороны сразу — на ID-картах КР серия/номер/дата
 * выдачи/кем выдан/адрес обычно на обороте, лицевая сторона их не содержит.
 */

import Anthropic from '@anthropic-ai/sdk'
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod'
import { z } from 'zod'
import { getCurrentUser } from '@/entities/user/api/getCurrentUser'
import { validatePassportPhotoDataUrl } from '../model/validatePassportPhotoDataUrl'

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

const PassportExtraction = z.object({
	fullName: z.string().describe('ФИО полностью, как написано в документе; пустая строка, если не удалось прочитать'),
	birthDate: z
		.string()
		.nullable()
		.describe('Дата рождения в формате YYYY-MM-DD; null, если не удалось прочитать'),
	documentSeries: z.string().describe('Серия документа; пустая строка, если серии нет'),
	documentNumber: z.string().describe('Номер документа; пустая строка, если не удалось прочитать'),
	issueDate: z
		.string()
		.nullable()
		.describe('Дата выдачи в формате YYYY-MM-DD; null, если не удалось прочитать'),
	issuedBy: z.string().describe('Орган, выдавший документ; пустая строка, если не видно'),
	address: z
		.string()
		.describe('Адрес прописки/проживания, если он есть на документе; пустая строка, если не видно'),
})

export type PassportExtraction = z.infer<typeof PassportExtraction>

export type ExtractPassportDataResult =
	| { ok: true; data: PassportExtraction }
	| { ok: false; error: string }

function toImageBlock(dataUrl: string) {
	const [, mediaType, base64Data] =
		dataUrl.match(/^data:(image\/[a-z]+);base64,(.+)$/) ?? []
	if (!mediaType || !base64Data) return null

	return {
		type: 'image' as const,
		source: {
			type: 'base64' as const,
			media_type: mediaType as 'image/jpeg' | 'image/png' | 'image/webp',
			data: base64Data,
		},
	}
}

export async function extractPassportDataAction(input: {
	front: string
	back: string | null
}): Promise<ExtractPassportDataResult> {
	const user = await getCurrentUser()
	if (!user || user.role !== 'student') {
		return { ok: false, error: 'Нет доступа' }
	}

	if (!validatePassportPhotoDataUrl(input.front)) {
		return { ok: false, error: 'Неподдерживаемый файл фото (лицевая сторона)' }
	}
	if (input.back && !validatePassportPhotoDataUrl(input.back)) {
		return { ok: false, error: 'Неподдерживаемый файл фото (обратная сторона)' }
	}

	const frontBlock = toImageBlock(input.front)
	const backBlock = input.back ? toImageBlock(input.back) : null

	if (!frontBlock || (input.back && !backBlock)) {
		return { ok: false, error: 'Не удалось прочитать файл' }
	}

	try {
		const response = await anthropic.messages.parse({
			model: 'claude-opus-5',
			max_tokens: 1024,
			output_config: {
				format: zodOutputFormat(PassportExtraction),
			},
			system:
				'Ты распознаёшь паспорт или ID-карту студента по фото для заполнения договора об обучении. ' +
				'Тебе присылают лицевую сторону, и если она есть — обратную сторону тоже (на ID-картах КР ' +
				'серия, номер, дата выдачи, орган выдачи и адрес прописки обычно печатаются именно на обороте). ' +
				'Смотри на обе стороны вместе и собери итог по всем полям сразу. ' +
				'Извлеки только то, что реально видно на фото — не выдумывай данные. Если поле не видно или ' +
				'нечитаемо (например прислали только лицевую сторону, а поле только на обороте) — верни ' +
				'пустую строку (для текстовых полей) или null (для дат).',
			messages: [
				{
					role: 'user',
					content: [
						{ type: 'text', text: 'Лицевая сторона:' },
						frontBlock,
						...(backBlock
							? [{ type: 'text' as const, text: 'Обратная сторона:' }, backBlock]
							: []),
						{
							type: 'text',
							text: 'Распознай данные документа по этим фото.',
						},
					],
				},
			],
		})

		if (!response.parsed_output) {
			return { ok: false, error: 'Не удалось распознать документ, попробуйте другое фото' }
		}

		return { ok: true, data: response.parsed_output }
	} catch {
		return { ok: false, error: 'Не удалось распознать документ, попробуйте другое фото' }
	}
}
