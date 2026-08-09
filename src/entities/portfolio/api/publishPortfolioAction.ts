'use server'

import { revalidatePath } from 'next/cache'
/** Прямой импорт — см. комментарий в entities/group/api/authorizeGroupStaff.ts. */
import { authorizeGroupStaff } from '@/entities/group/api/authorizeGroupStaff'
import { getPortfolioById, publishPortfolio } from './portfolioApi'

export async function publishPortfolioAction(id: string) {
	const previous = await getPortfolioById(id)
	if (!previous) {
		return null
	}

	const authorized = await authorizeGroupStaff(previous.groupId)
	if (!authorized.ok) {
		return null
	}

	const updated = await publishPortfolio(id)

	if (!updated) {
		return null
	}

	revalidatePath('/support/portfolio')
	revalidatePath('/mentor/portfolio')
	revalidatePath('/student/portfolio')
	revalidatePath('/portfolio')

	return updated
}
