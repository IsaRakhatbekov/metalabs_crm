export type StudentStatus = 'active' | 'completed' | 'expelled'

export type StudentParentContacts = {
	name: string
	phone: string
}

/** Полная модель студента (§3.7). Агрегаты (прогресс, допуск, оплата) — не здесь: считаются из других сущностей. */
export type StudentFull = {
	id: string
	fullName: string
	phone: string
	gmail: string
	parentContacts: StudentParentContacts
	login: string
	groupId: string
	status: StudentStatus
}

export type CreateStudentInput = Omit<StudentFull, 'id'>

export type UpdateStudentInput = Partial<Omit<StudentFull, 'id' | 'login'>>
