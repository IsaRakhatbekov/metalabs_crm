'use server'

import { revalidatePath } from 'next/cache'
/** getCurrentUser — напрямую из api/, не из барреля entities/user: см. комментарий в самом файле. */
import { getCurrentUser } from '@/entities/user/api/getCurrentUser'
import { deletePortfolio, getPortfolioById } from './portfolioApi'

/** Студент удаляет только своё портфолио. */
export async function deletePortfolioAction(id: string) {
	const previous = await getPortfolioById(id)
	if (!previous) {
		return false
	}

	const reviewer = await getCurrentUser()
	if (
		!reviewer ||
		reviewer.role !== 'student' ||
		reviewer.profileId !== previous.studentId
	) {
		return false
	}

	const deleted = await deletePortfolio(id)

	if (!deleted) {
		return false
	}

	revalidatePath('/student/portfolio')
	revalidatePath('/portfolio')

	return true
}
