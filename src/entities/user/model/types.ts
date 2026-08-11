/** Роли и аккаунт для входа (отдельно от student/employee профилей). */

export type UserRole =
	| 'student'
	| 'mentor'
	| 'support'
	| 'manager'
	| 'director'
	| 'marketing'

export type UserStatus = 'active' | 'disabled'

export type AuthUser = {
	id: string
	login: string
	/** Моки: пароль открытым текстом. На бэке — hash. */
	password: string
	fullName: string
	phone: string
	/** Активная роль сейчас (какой кабинет открыт) — одна из `roles`. */
	role: UserRole
	/**
	 * Все роли этого логина. У большинства пользователей — один элемент,
	 * совпадающий с `role`. Мультиролевые (напр. директор+ментор) переключают
	 * активную роль через switchActiveRoleAction, roles при этом не меняется.
	 */
	roles: UserRole[]
	status: UserStatus
	/**
	 * id профиля (student / employee) для ТЕКУЩЕЙ активной роли.
	 * У manager/director может быть null.
	 */
	profileId: string | null
	/**
	 * profileId для остальных ролей мультиролевого пользователя (role → profileId).
	 * Заполняется только когда `roles.length > 1`; при переключении роли новый
	 * profileId берётся отсюда.
	 */
	roleProfiles?: Partial<Record<UserRole, string | null>>
}

export type CreateAuthUserInput = Omit<AuthUser, 'id'>
