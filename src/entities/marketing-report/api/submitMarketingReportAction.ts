'use server'

/** СММ заполняет и отправляет отчёт — летит директору. */

import { revalidatePath } from 'next/cache'
import { getCurrentUser } from '@/entities/user/api/getCurrentUser'
import { createMarketingReport } from './marketingReportApi'
import type { CreateMarketingReportInput } from '../model/types'

export type MarketingReportFormInput = Omit<CreateMarketingReportInput, 'submittedBy'>

export type SubmitMarketingReportResult = { ok: true } | { ok: false; error: string }

export async function submitMarketingReportAction(
	input: MarketingReportFormInput,
): Promise<SubmitMarketingReportResult> {
	const user = await getCurrentUser()
	if (!user || user.role !== 'marketing') {
		return { ok: false, error: 'Нет доступа' }
	}

	if (!input.periodStart || !input.periodEnd) {
		return { ok: false, error: 'Укажите отчётный период' }
	}

	await createMarketingReport({
		...input,
		submittedBy: user.id,
		submittedByName: user.fullName,
		directorComment: null,
	})

	revalidatePath('/director/marketing-reports')
	revalidatePath('/marketing/reports')

	return { ok: true }
}
