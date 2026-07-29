/** Должность сотрудника (справочник для дропдауна). */

export type PositionSystemRole = 'mentor' | 'support' | 'manager'

export type PositionFull = {
	id: string
	name: string
	/**
	 * Системная роль для входа.
	 * null — своя должность без кабинета (логин не создаём).
	 */
	systemRole: PositionSystemRole | null
}

export type CreatePositionInput = {
	name: string
}
