'use server'

import { revalidatePath } from 'next/cache'
import { createStudent } from './studentApi'
import type { CreateStudentInput } from '../model/types'

export async function createStudentAction(input: CreateStudentInput) {
	const created = await createStudent(input)

	revalidatePath('/manager/students')
	revalidatePath('/manager/groups')
	revalidatePath(`/manager/groups/${created.groupId}`)

	return created
}
