'use server'

/**
 * Самообслуживание студента: редактирует только СВОЙ профиль (id берём из
 * сессии, не из клиента) и только безопасный набор личных полей — группу,
 * статус, дату зачисления и т.п. отсюда менять нельзя (это entities/student
 * updateStudentAction, отдельный, для директора/менеджера).
 */

import { revalidatePath } from 'next/cache'
import { updateStudent } from '@/entities/student'
import { getCurrentUser } from '@/features/auth'

export type UpdateMyProfileResult =
	| { ok: true }
	| { ok: false; error: string }

export async function updateMyProfileAction(input: {
	fullName: string
	phone: string
	gmail: string
	parentName: string
	parentPhone: string
}): Promise<UpdateMyProfileResult> {
	const user = await getCurrentUser()
	if (!user || user.role !== 'student' || !user.profileId) {
		return { ok: false, error: 'Нет доступа' }
	}

	const fullName = input.fullName.trim()
	const phone = input.phone.trim()

	if (!fullName) {
		return { ok: false, error: 'Укажите ФИО' }
	}
	if (!phone) {
		return { ok: false, error: 'Укажите номер телефона' }
	}

	try {
		const updated = await updateStudent(user.profileId, {
			fullName,
			phone,
			gmail: input.gmail.trim(),
			parentContacts: {
				name: input.parentName.trim(),
				phone: input.parentPhone.trim(),
			},
		})

		if (!updated) {
			return { ok: false, error: 'Не удалось сохранить' }
		}

		revalidatePath('/student')
		revalidatePath('/student/settings')
		return { ok: true }
	} catch (error) {
		return {
			ok: false,
			error: error instanceof Error ? error.message : 'Не удалось сохранить',
		}
	}
}
