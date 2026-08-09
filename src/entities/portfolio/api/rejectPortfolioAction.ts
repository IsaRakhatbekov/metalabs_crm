'use server'

import { revalidatePath } from 'next/cache'
/** Прямой импорт — см. комментарий в entities/group/api/authorizeGroupStaff.ts. */
import { authorizeGroupStaff } from '@/entities/group/api/authorizeGroupStaff'
import type { RejectPortfolioInput } from './portfolioApi'
import { getPortfolioById, rejectPortfolio } from './portfolioApi'

export async function rejectPortfolioAction(
	id: string,
	input: RejectPortfolioInput,
) {
	const previous = await getPortfolioById(id)
	if (!previous) {
		return null
	}

	const authorized = await authorizeGroupStaff(previous.groupId)
	if (!authorized.ok) {
		return null
	}

	const updated = await rejectPortfolio(id, input)

	if (!updated) {
		return null
	}

	revalidatePath('/support/portfolio')
	revalidatePath('/mentor/portfolio')
	revalidatePath('/student/portfolio')
	revalidatePath('/portfolio')

	return updated
}
