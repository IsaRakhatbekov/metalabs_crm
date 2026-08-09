/** Feature: auth — вход и регистрация студента. */

export {
	loginAction,
	logoutAction,
	registerStudentAction,
} from './api/authActions'
export type { AuthActionResult } from './api/authActions'
export { getCurrentUser } from '@/entities/user/api/getCurrentUser'

export { LoginForm } from './ui/LoginForm'
export { LogoutButton } from './ui/LogoutButton'
export { RegisterForm } from './ui/RegisterForm'
