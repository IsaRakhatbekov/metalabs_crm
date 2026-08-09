'use server'

import { revalidatePath } from 'next/cache'
/** getCurrentUser — напрямую из api/, не из барреля entities/user: см. комментарий в самом файле. */
import { getCurrentUser } from '@/entities/user/api/getCurrentUser'
import type { CreatePortfolioInput } from '../model/types'
import { createPortfolio } from './portfolioApi'

/** Студент создаёт только своё портфолио — id студента берём из сессии. */
export async function createPortfolioAction(input: CreatePortfolioInput) {
	const reviewer = await getCurrentUser()
	if (
		!reviewer ||
		reviewer.role !== 'student' ||
		reviewer.profileId !== input.studentId
	) {
		throw new Error('Нет доступа')
	}

	const created = await createPortfolio(input)

	revalidatePath('/student/portfolio')
	revalidatePath('/portfolio')

	return created
}
