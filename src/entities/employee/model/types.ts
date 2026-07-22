import type { GroupStatus } from '@/entities/group'

export type EmployeeRole = 'mentor' | 'support'

export type EmployeeStatus = 'active' | 'archived'

/** Полная модель сотрудника. Группы не храним — считаются из group.mentor / group.support. */
export type EmployeeFull = {
	id: string
	fullName: string
	phone: string
	login: string
	role: EmployeeRole
	status: EmployeeStatus
}

export type CreateEmployeeInput = Omit<EmployeeFull, 'id'>

export type UpdateEmployeeInput = Partial<Omit<EmployeeFull, 'id' | 'login'>>

/** Срез группы для карточки сотрудника — собирается на странице из entities/group */
export type EmployeeGroupInfo = {
	id: string
	name: string
	time: string
	status: GroupStatus
	progress: number
}
