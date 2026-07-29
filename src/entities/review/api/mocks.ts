/** Моки отзывов для витрины. */

import type { ReviewFull } from '../model/types'

export const reviewsMock: ReviewFull[] = [
	{
		id: 'review-1',
		authorName: 'Тимур Каримов',
		courseLabel: 'UX/UI Design-02',
		text: 'За полгода собрал портфолио, с которым прошёл собеседование. Ментор разбирал макеты по делу, без воды.',
		rating: 5,
		status: 'published',
		publishedAt: '2026-03-12T10:00:00.000Z',
	},
	{
		id: 'review-2',
		authorName: 'Айнура Сейтбекова',
		courseLabel: 'UX/UI Design-02',
		text: 'Нравится, что сразу работаем над реальными экранами, а не только теория. Скриншоты из курса до сих пор в портфолио.',
		rating: 5,
		status: 'published',
		publishedAt: '2026-03-18T14:00:00.000Z',
	},
	{
		id: 'review-3',
		authorName: 'Данияр Осмонов',
		courseLabel: 'Frontend JS-01',
		text: 'После пробного остался: темп нормальный, ДЗ проверяют быстро, по коду дают конкретные правки.',
		rating: 4,
		status: 'published',
		publishedAt: '2026-05-02T09:00:00.000Z',
	},
	{
		id: 'review-4',
		authorName: 'Жанна Турдубекова',
		courseLabel: 'Python PY-03',
		text: 'Понятно объясняют, даже если до этого почти не писала код. Видно прогресс по неделям.',
		rating: 5,
		status: 'published',
		publishedAt: '2026-07-08T11:00:00.000Z',
	},
	{
		id: 'review-5',
		authorName: 'Черновик',
		courseLabel: 'Frontend React-04',
		text: 'Не должен попасть на витрину.',
		rating: 3,
		status: 'draft',
		publishedAt: null,
	},
]
