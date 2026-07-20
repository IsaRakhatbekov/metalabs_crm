'use server'

import { revalidatePath } from 'next/cache'
import { publishPortfolio } from './portfolioApi'

export async function publishPortfolioAction(id: string) {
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
