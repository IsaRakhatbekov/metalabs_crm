'use server'

/** Самообслуживание студента: фото профиля — отдельное действие, сохраняется сразу при выборе файла. */

import { revalidatePath } from 'next/cache'
import { updateStudent } from '@/entities/student'
import { validateAvatarDataUrl } from '@/entities/student/model/validateAvatarDataUrl'
import { getCurrentUser } from '@/features/auth'

export type UpdateMyAvatarResult =
	| { ok: true }
	| { ok: false; error: string }

export async function updateMyAvatarAction(
	avatarUrl: string | null,
): Promise<UpdateMyAvatarResult> {
	const user = await getCurrentUser()
	if (!user || user.role !== 'student' || !user.profileId) {
		return { ok: false, error: 'Нет доступа' }
	}

	if (avatarUrl != null && !validateAvatarDataUrl(avatarUrl)) {
		return { ok: false, error: 'Неподдерживаемый файл' }
	}

	const updated = await updateStudent(user.profileId, { avatarUrl })
	if (!updated) {
		return { ok: false, error: 'Не удалось сохранить' }
	}

	revalidatePath('/student')
	revalidatePath('/student/settings')
	return { ok: true }
}
