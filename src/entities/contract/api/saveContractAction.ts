'use server'

/** Самообслуживание студента: сохранить/отправить свой договор — только свои данные. */

import { revalidatePath } from 'next/cache'
import { getGroupById } from '@/entities/group'
import { getStudentById } from '@/entities/student'
import { getCurrentUser } from '@/entities/user/api/getCurrentUser'
import {
	createContract,
	getContractByStudentId,
	updateContract,
} from './contractApi'
import { validatePassportPhotoDataUrl } from '../model/validatePassportPhotoDataUrl'

export type SaveContractInput = {
	documentFrontPhotoUrl: string | null
	documentBackPhotoUrl: string | null
	fullName: string
	birthDate: string | null
	documentType: string
	documentSeries: string
	documentNumber: string
	issueDate: string | null
	issuedBy: string
	address: string
	/** true — отправить менеджеру сейчас; false — просто сохранить черновик. */
	submit: boolean
}

export type SaveContractResult =
	| { ok: true }
	| { ok: false; error: string }

export async function saveContractAction(
	input: SaveContractInput,
): Promise<SaveContractResult> {
	const user = await getCurrentUser()
	if (!user || user.role !== 'student' || !user.profileId) {
		return { ok: false, error: 'Нет доступа' }
	}

	if (input.documentFrontPhotoUrl && !validatePassportPhotoDataUrl(input.documentFrontPhotoUrl)) {
		return { ok: false, error: 'Неподдерживаемый файл фото (лицевая сторона)' }
	}
	if (input.documentBackPhotoUrl && !validatePassportPhotoDataUrl(input.documentBackPhotoUrl)) {
		return { ok: false, error: 'Неподдерживаемый файл фото (обратная сторона)' }
	}

	const fullName = input.fullName.trim()
	if (!fullName) {
		return { ok: false, error: 'Укажите ФИО' }
	}

	const student = await getStudentById(user.profileId)
	if (!student) {
		return { ok: false, error: 'Студент не найден' }
	}

	const group = await getGroupById(student.groupId)

	try {
		const existing = await getContractByStudentId(user.profileId)

		const commonFields = {
			documentFrontPhotoUrl: input.documentFrontPhotoUrl,
			documentBackPhotoUrl: input.documentBackPhotoUrl,
			fullName,
			birthDate: input.birthDate || null,
			documentType: input.documentType,
			documentSeries: input.documentSeries.trim(),
			documentNumber: input.documentNumber.trim(),
			issueDate: input.issueDate || null,
			issuedBy: input.issuedBy.trim(),
			address: input.address.trim(),
			courseName: group?.name ?? '',
			courseStartDate: group?.dates.start ?? null,
			monthlyPrice: group?.price ?? null,
		}

		const statusFields = {
			status: input.submit ? ('submitted' as const) : ('draft' as const),
			submittedAt: input.submit
				? new Date().toISOString()
				: (existing?.submittedAt ?? null),
		}

		const saved = existing
			? existing
			: await createContract({ studentId: user.profileId, ...commonFields })

		await updateContract(saved.id, { ...commonFields, ...statusFields })

		revalidatePath('/student/contract')
		revalidatePath('/manager')
		revalidatePath(`/manager/contracts/${saved.id}`)
		return { ok: true }
	} catch (error) {
		return {
			ok: false,
			error: error instanceof Error ? error.message : 'Не удалось сохранить',
		}
	}
}
