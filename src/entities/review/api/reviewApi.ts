/**
 * API отзывов для витрины.
 * Когда есть NEXT_PUBLIC_API_URL:
 *   GET /reviews?status=
 */

import type { ReviewFull, ReviewStatus } from '../model/types'
import { reviewsMock } from './mocks'

const API_BASE = process.env.NEXT_PUBLIC_API_URL

export type GetReviewsParams = {
	status?: ReviewStatus
}

async function readJson<T>(response: Response): Promise<T> {
	return response.json() as Promise<T>
}

export async function getReviews(
	params: GetReviewsParams = {},
): Promise<ReviewFull[]> {
	if (API_BASE) {
		const search = new URLSearchParams()
		if (params.status) search.set('status', params.status)
		const query = search.toString()
		const response = await fetch(
			`${API_BASE}/reviews${query ? `?${query}` : ''}`,
			{ cache: 'no-store' },
		)

		if (!response.ok) throw new Error('Не удалось загрузить отзывы')
		return readJson(response)
	}

	return reviewsMock.filter(item => {
		if (params.status && item.status !== params.status) return false
		return true
	})
}
