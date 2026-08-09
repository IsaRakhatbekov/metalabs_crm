'use server'

import { revalidatePath } from 'next/cache'
/** getCurrentUser — напрямую из api/, не из барреля entities/user: см. комментарий в самом файле. */
import { getCurrentUser } from '@/entities/user/api/getCurrentUser'
import type { UpdatePortfolioInput } from '../model/types'
import { getPortfolioById, updatePortfolio } from './portfolioApi'

/**
 * Студент меняет контент карточки.
 * Если была на модерации или опубликована — снова черновик (нужна повторная проверка).
 */
export async function updatePortfolioAction(
	id: string,
	input: UpdatePortfolioInput,
) {
	const previous = await getPortfolioById(id)

	if (!previous) {
		return null
	}

	const reviewer = await getCurrentUser()
	if (
		!reviewer ||
		reviewer.role !== 'student' ||
		reviewer.profileId !== previous.studentId
	) {
		return null
	}

	const shouldResetToDraft =
		previous.status === 'pending' || previous.status === 'published'

	const updated = await updatePortfolio(id, {
		...input,
		...(shouldResetToDraft
			? {
					status: 'draft' as const,
					publishedAt: null,
					rejectReason: null,
				}
			: {}),
	})

	if (!updated) {
		return null
	}

	revalidatePath('/student/portfolio')
	revalidatePath('/portfolio')

	return updated
}
