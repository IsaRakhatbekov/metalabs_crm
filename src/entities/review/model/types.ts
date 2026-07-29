/** Отзыв выпускника / студента для публичной витрины. */

export type ReviewStatus = 'draft' | 'published'

export type ReviewFull = {
	id: string
	/** Имя автора — публикуется с согласия, без контактов */
	authorName: string
	/** Подпись курса текстом (не FK — витрина не зависит от переименования группы) */
	courseLabel: string
	text: string
	/** 1–5 */
	rating: number
	status: ReviewStatus
	publishedAt: string | null
}

export type CreateReviewInput = Omit<ReviewFull, 'id' | 'status' | 'publishedAt'>
