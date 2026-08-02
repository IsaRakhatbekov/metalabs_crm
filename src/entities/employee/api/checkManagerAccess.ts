import { getEmployeeById } from './employeeApi'

/**
 * true — менеджер с ограниченным доступом: не может удалять записи (студентов,
 * группы) и менять финансовые условия (план оплаты, скидка, отсрочка), но может
 * фиксировать факт оплаты. Для director/mentor/support/student — всегда false,
 * ограничение имеет смысл только для менеджера.
 */
export async function isRestrictedManagerAccess(reviewer: {
	role: string
	profileId: string | null
}): Promise<boolean> {
	if (reviewer.role !== 'manager' || !reviewer.profileId) return false

	const employee = await getEmployeeById(reviewer.profileId)
	return employee?.accessLevel === 'restricted'
}
