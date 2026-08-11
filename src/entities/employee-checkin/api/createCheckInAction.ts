'use server'

/**
 * Ментор/саппорт сам отмечает приход на конкретный урок — фото + реальное
 * время. Опоздание (>LATE_THRESHOLD_MINUTES от начала урока по расписанию
 * группы) автоматически создаёт запись в журнале отсутствий (тип 'late') и
 * шлёт директору сообщение в Telegram с историей опозданий этого сотрудника.
 */

import { revalidatePath } from 'next/cache'
import { createAbsenceRecord, getAbsenceRecords } from '@/entities/employee-attendance/api/employeeAttendanceApi'
import { getCurrentUser } from '@/entities/user/api/getCurrentUser'
import { validateImageDataUrl } from '@/shared/lib/validateImageDataUrl'
import { notifyDirector } from '@/shared/lib/telegram/notifyDirector'
import { createEmployeeCheckIn } from './employeeCheckInApi'
import { LATE_THRESHOLD_MINUTES } from '../model/types'

const MAX_PHOTO_LENGTH = 3_000_000

export type CreateCheckInInput = {
	groupId: string
	groupName: string
	lessonId: string
	/** YYYY-MM-DD */
	date: string
	/** HH:mm */
	scheduledTime: string
	photoDataUrl: string
}

export type CreateCheckInResult = { ok: true } | { ok: false; error: string }

function formatRuDate(value: string): string {
	const [year, month, day] = value.split('-')
	if (!year || !month || !day) return value
	return `${day}.${month}.${year}`
}

export async function createCheckInAction(
	input: CreateCheckInInput,
): Promise<CreateCheckInResult> {
	const user = await getCurrentUser()
	if (!user || (user.role !== 'mentor' && user.role !== 'support') || !user.profileId) {
		return { ok: false, error: 'Нет доступа' }
	}

	if (!input.groupId || !input.lessonId || !input.date || !input.scheduledTime) {
		return { ok: false, error: 'Не хватает данных урока' }
	}

	if (!validateImageDataUrl(input.photoDataUrl, MAX_PHOTO_LENGTH)) {
		return { ok: false, error: 'Некорректное фото' }
	}

	const employeeId = user.profileId
	const now = new Date()
	const [hours, minutes] = input.scheduledTime.split(':').map(Number)
	const scheduled = new Date(now)
	scheduled.setHours(hours || 0, minutes || 0, 0, 0)
	const minutesLate = Math.max(
		0,
		Math.round((now.getTime() - scheduled.getTime()) / 60000),
	)
	const status = minutesLate > LATE_THRESHOLD_MINUTES ? 'late' : 'on-time'

	await createEmployeeCheckIn({
		employeeId,
		employeeName: user.fullName,
		groupId: input.groupId,
		groupName: input.groupName,
		lessonId: input.lessonId,
		date: input.date,
		scheduledTime: input.scheduledTime,
		checkedInAt: now.toISOString(),
		photoDataUrl: input.photoDataUrl,
		minutesLate,
		status,
	})

	if (status === 'late') {
		await createAbsenceRecord({
			employeeId,
			employeeName: user.fullName,
			type: 'late',
			dateFrom: input.date,
			dateTo: input.date,
			substituteEmployeeId: null,
			substituteEmployeeName: null,
			paid: false,
			deductionAmount: 0,
			substituteBonusAmount: 0,
			studentId: null,
			studentName: null,
			extraLessonAmount: 0,
			comment: `Опоздал на ${minutesLate} мин. (${input.groupName})`,
			recordedBy: user.id,
		})

		const lateHistory = await getAbsenceRecords({ employeeId, type: 'late' })
		const ordinal = lateHistory.length
		const historyLines = lateHistory
			.slice(0, 10)
			.map(record => `• ${formatRuDate(record.dateFrom)} — ${record.comment ?? ''}`)
			.join('\n')

		await notifyDirector(
			`⚠️ ${user.fullName} опоздал(а) уже ${ordinal}-й раз\n\nОпоздания:\n${historyLines}`,
		)
	}

	revalidatePath('/mentor/attendance')
	revalidatePath('/support/attendance')
	revalidatePath('/director/employees')
	revalidatePath('/director/reports/employee-attendance')

	return { ok: true }
}
