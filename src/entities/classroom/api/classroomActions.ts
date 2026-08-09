'use server'

/** Actions аудиторий — только директор. */

import { revalidatePath } from 'next/cache'
import { getGroups } from '@/entities/group'
import { getUserById } from '@/entities/user'
import { getSession } from '@/shared/lib/session'
import { findGroupsUsingClassroom } from '../model/findGroupsUsingClassroom'
import { formatClassroomInUseError } from '../model/formatClassroomInUseError'
import {
	createClassroom,
	deleteClassroom,
	updateClassroom,
} from './classroomApi'

async function requireDirector() {
	const session = await getSession()
	if (!session) throw new Error('Нет доступа')
	const user = await getUserById(session.userId)
	if (!user || user.role !== 'director') throw new Error('Нет доступа')
	return user
}

export async function createClassroomAction(input: {
	name: string
}): Promise<{ ok: true } | { ok: false; error: string }> {
	try {
		await requireDirector()
		const name = input.name.trim()
		if (!name) return { ok: false, error: 'Укажите название или номер' }
		await createClassroom({ name })
		revalidatePath('/director/settings')
		revalidatePath('/manager/groups')
		revalidatePath('/director/groups')
		return { ok: true }
	} catch (error) {
		return {
			ok: false,
			error: error instanceof Error ? error.message : 'Ошибка',
		}
	}
}

export async function updateClassroomAction(
	id: string,
	input: { name: string },
): Promise<{ ok: true } | { ok: false; error: string }> {
	try {
		await requireDirector()
		const name = input.name.trim()
		if (!name) return { ok: false, error: 'Укажите название или номер' }
		const updated = await updateClassroom(id, { name })
		if (!updated) return { ok: false, error: 'Аудитория не найдена' }
		revalidatePath('/director/settings')
		revalidatePath('/manager/groups')
		return { ok: true }
	} catch (error) {
		return {
			ok: false,
			error: error instanceof Error ? error.message : 'Ошибка',
		}
	}
}

export async function deleteClassroomAction(
	id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
	try {
		await requireDirector()

		const groups = await getGroups()
		const blockingGroups = findGroupsUsingClassroom(id, groups)
		if (blockingGroups.length > 0) {
			return { ok: false, error: formatClassroomInUseError(blockingGroups) }
		}

		const ok = await deleteClassroom(id)
		if (!ok) return { ok: false, error: 'Аудитория не найдена' }
		revalidatePath('/director/settings')
		revalidatePath('/manager/groups')
		return { ok: true }
	} catch (error) {
		return {
			ok: false,
			error: error instanceof Error ? error.message : 'Ошибка',
		}
	}
}
