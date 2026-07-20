'use server'

import { revalidatePath } from 'next/cache'
import { deletePortfolio } from './portfolioApi'

export async function deletePortfolioAction(id: string) {
	const deleted = await deletePortfolio(id)

	if (!deleted) {
		return false
	}

	revalidatePath('/student/portfolio')
	revalidatePath('/portfolio')

	return true
}
