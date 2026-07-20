'use server'

import { revalidatePath } from 'next/cache'
import type { RejectPortfolioInput } from './portfolioApi'
import { rejectPortfolio } from './portfolioApi'

export async function rejectPortfolioAction(
	id: string,
	input: RejectPortfolioInput,
) {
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
