/** Публичное API сущности Review (витрина). */

export type {
	CreateReviewInput,
	ReviewFull,
	ReviewStatus,
} from './model/types'

export type { GetReviewsParams } from './api/reviewApi'
export { getReviews } from './api/reviewApi'
export { reviewsMock } from './api/mocks'
