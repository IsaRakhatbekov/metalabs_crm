'use server'

/** Директор оставляет комментарий к отчёту СММ — просто заметка, без формального статуса. */

import { revalidatePath } from 'next/cache'
import { getCurrentUser } from '@/entities/user/api/getCurrentUser'
import { setMarketingReportDirectorComment } from './marketingReportApi'

export type SetDirectorCommentResult = { ok: true } | { ok: false; error: string }

export async function setDirectorCommentAction(
	reportId: string,
	comment: string,
): Promise<SetDirectorCommentResult> {
	const user = await getCurrentUser()
	if (!user || user.role !== 'director') {
		return { ok: false, error: 'Нет доступа' }
	}

	const updated = await setMarketingReportDirectorComment(reportId, comment.trim())
	if (!updated) {
		return { ok: false, error: 'Отчёт не найден' }
	}

	revalidatePath('/director/marketing-reports')
	revalidatePath(`/director/marketing-reports/${reportId}`)

	return { ok: true }
}
