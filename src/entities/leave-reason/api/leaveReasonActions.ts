'use server'

/** Actions причин ухода — создать может Директор или Менеджер, управлять списком (переименовать/удалить) только Директор. */

import { revalidatePath } from 'next/cache'
import { getUserById } from '@/entities/user'
import { getSession } from '@/shared/lib/session'
import type { LeaveReasonTargetType } from '../model/types'
import {
	createLeaveReason,
	deleteLeaveReason,
	updateLeaveReason,
} from './leaveReasonApi'

async function requireDirectorOrManager() {
	const session = await getSession()
	if (!session) throw new Error('Нет доступа')
	const user = await getUserById(session.userId)
	if (!user || (user.role !== 'director' && user.role !== 'manager')) {
		throw new Error('Нет доступа')
	}
	return user
}

async function requireDirector() {
	const session = await getSession()
	if (!session) throw new Error('Нет доступа')
	const user = await getUserById(session.userId)
	if (!user || user.role !== 'director') throw new Error('Нет доступа')
	return user
}

export async function createLeaveReasonAction(input: {
	label: string
	targetType: LeaveReasonTargetType
}): Promise<
	{ ok: true; id: string } | { ok: false; error: string }
> {
	try {
		await requireDirectorOrManager()
		const label = input.label.trim()
		if (!label) return { ok: false, error: 'Укажите причину' }
		const created = await createLeaveReason({
			label,
			targetType: input.targetType,
		})
		revalidatePath('/director/settings')
		revalidatePath('/manager/settings')
		return { ok: true, id: created.id }
	} catch (error) {
		return {
			ok: false,
			error: error instanceof Error ? error.message : 'Ошибка',
		}
	}
}

export async function updateLeaveReasonAction(
	id: string,
	input: { label: string },
): Promise<{ ok: true } | { ok: false; error: string }> {
	try {
		await requireDirector()
		const label = input.label.trim()
		if (!label) return { ok: false, error: 'Укажите причину' }
		const updated = await updateLeaveReason(id, { label })
		if (!updated) return { ok: false, error: 'Причина не найдена' }
		revalidatePath('/director/settings')
		revalidatePath('/manager/settings')
		return { ok: true }
	} catch (error) {
		return {
			ok: false,
			error: error instanceof Error ? error.message : 'Ошибка',
		}
	}
}

export async function deleteLeaveReasonAction(
	id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
	try {
		await requireDirector()
		const ok = await deleteLeaveReason(id)
		if (!ok) return { ok: false, error: 'Причина не найдена' }
		revalidatePath('/director/settings')
		revalidatePath('/manager/settings')
		return { ok: true }
	} catch (error) {
		return {
			ok: false,
			error: error instanceof Error ? error.message : 'Ошибка',
		}
	}
}
