/** Роли и аккаунт для входа (отдельно от student/employee профилей). */

export type UserRole =
	| 'student'
	| 'mentor'
	| 'support'
	| 'manager'
	| 'director'

export type UserStatus = 'active' | 'disabled'

export type AuthUser = {
	id: string
	login: string
	/** Моки: пароль открытым текстом. На бэке — hash. */
	password: string
	fullName: string
	phone: string
	role: UserRole
	status: UserStatus
	/**
	 * id профиля: student / employee.
	 * У manager/director может быть null.
	 */
	profileId: string | null
}

export type CreateAuthUserInput = Omit<AuthUser, 'id'>
