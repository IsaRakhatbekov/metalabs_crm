'use server'

import { revalidatePath } from 'next/cache'
import type { CreatePortfolioInput } from '../model/types'
import { createPortfolio } from './portfolioApi'

export async function createPortfolioAction(input: CreatePortfolioInput) {
	const created = await createPortfolio(input)

	revalidatePath('/student/portfolio')
	revalidatePath('/portfolio')

	return created
}
