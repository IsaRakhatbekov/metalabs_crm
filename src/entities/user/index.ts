/** Публичное API сущности User (аккаунт). */

export type {
	AuthUser,
	CreateAuthUserInput,
	UserRole,
	UserStatus,
} from './model/types'

export {
	createAuthUser,
	getUserById,
	getUserByLogin,
	getUserByProfileId,
	getUsers,
	homePathForRole,
	updateAuthUser,
} from './api/userApi'
export type { GetUsersParams } from './api/userApi'

export { usersMock } from './api/mocks'
