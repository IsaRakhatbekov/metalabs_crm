'use server'

/** Actions по отсутствиям/заменам — фиксировать может Директор или Менеджер (полного доступа). */

import { revalidatePath } from 'next/cache'
import { getEmployeeById } from '@/entities/employee'
import { getStudentById } from '@/entities/student'
import { getUserById } from '@/entities/user'
import { getSession } from '@/shared/lib/session'
import type { AbsenceType } from '../model/types'
import { createAbsenceRecord, deleteAbsenceRecord } from './employeeAttendanceApi'

async function requireDirectorOrManager() {
	const session = await getSession()
	if (!session) throw new Error('Нет доступа')
	const user = await getUserById(session.userId)
	if (!user || (user.role !== 'director' && user.role !== 'manager')) {
		throw new Error('Нет доступа')
	}
	return user
}

export type CreateAbsenceRecordActionResult =
	| { ok: true }
	| { ok: false; error: string }

export async function createAbsenceRecordAction(input: {
	employeeId: string
	type: AbsenceType
	dateFrom: string
	dateTo: string
	substituteEmployeeId?: string
	paid: boolean
	deductionAmount: number
	substituteBonusAmount: number
	studentId?: string
	extraLessonAmount?: number
	comment?: string
}): Promise<CreateAbsenceRecordActionResult> {
	try {
		const reviewer = await requireDirectorOrManager()

		const employee = await getEmployeeById(input.employeeId)
		if (!employee) return { ok: false, error: 'Сотрудник не найден' }

		if (!input.dateFrom || !input.dateTo) {
			return { ok: false, error: 'Укажите даты' }
		}
		if (input.dateFrom > input.dateTo) {
			return { ok: false, error: 'Дата начала позже даты окончания' }
		}

		let substituteEmployeeName: string | null = null
		if (input.type === 'substitution') {
			if (!input.substituteEmployeeId) {
				return { ok: false, error: 'Укажите замещающего сотрудника' }
			}
			const substitute = await getEmployeeById(input.substituteEmployeeId)
			if (!substitute) {
				return { ok: false, error: 'Замещающий сотрудник не найден' }
			}
			substituteEmployeeName = substitute.fullName
		}

		let studentName: string | null = null
		if (input.type === 'extra-lesson') {
			if (!input.studentId) {
				return { ok: false, error: 'Укажите студента' }
			}
			const student = await getStudentById(input.studentId)
			if (!student) {
				return { ok: false, error: 'Студент не найден' }
			}
			if (!input.extraLessonAmount || input.extraLessonAmount <= 0) {
				return { ok: false, error: 'Укажите сумму доп. занятия' }
			}
			studentName = student.fullName
		}

		await createAbsenceRecord({
			employeeId: employee.id,
			employeeName: employee.fullName,
			type: input.type,
			dateFrom: input.dateFrom,
			dateTo: input.dateTo,
			substituteEmployeeId:
				input.type === 'substitution' ? (input.substituteEmployeeId ?? null) : null,
			substituteEmployeeName:
				input.type === 'substitution' ? substituteEmployeeName : null,
			paid: input.paid,
			deductionAmount: input.paid ? 0 : Math.max(0, input.deductionAmount || 0),
			substituteBonusAmount:
				input.type === 'substitution'
					? Math.max(0, input.substituteBonusAmount || 0)
					: 0,
			studentId: input.type === 'extra-lesson' ? (input.studentId ?? null) : null,
			studentName: input.type === 'extra-lesson' ? studentName : null,
			extraLessonAmount:
				input.type === 'extra-lesson' ? Math.max(0, input.extraLessonAmount || 0) : 0,
			comment: input.comment?.trim() || null,
			recordedBy: reviewer.profileId ?? reviewer.id,
		})

		revalidatePath('/director/employees')
		revalidatePath(`/director/employees/${employee.id}`)
		revalidatePath('/manager/employees')
		revalidatePath('/director/payments')

		return { ok: true }
	} catch (error) {
		return {
			ok: false,
			error: error instanceof Error ? error.message : 'Не удалось сохранить запись',
		}
	}
}

export async function deleteAbsenceRecordAction(
	id: string,
	employeeId: string,
): Promise<CreateAbsenceRecordActionResult> {
	try {
		await requireDirectorOrManager()
		const ok = await deleteAbsenceRecord(id)
		if (!ok) return { ok: false, error: 'Запись не найдена' }

		revalidatePath('/director/employees')
		revalidatePath(`/director/employees/${employeeId}`)
		revalidatePath('/manager/employees')
		revalidatePath('/director/payments')

		return { ok: true }
	} catch (error) {
		return {
			ok: false,
			error: error instanceof Error ? error.message : 'Не удалось удалить запись',
		}
	}
}
