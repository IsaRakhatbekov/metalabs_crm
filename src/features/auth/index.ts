/** Feature: auth — вход, регистрация, апрув заявок. */

export {
	approveStaffApplicationAction,
	getCurrentUser,
	loginAction,
	logoutAction,
	registerStaffAction,
	registerStudentAction,
	rejectStaffApplicationAction,
} from './api/authActions'
export type {
	AuthActionResult,
	RegisterStaffResult,
	ReviewApplicationResult,
} from './api/authActions'

export { LoginForm } from './ui/LoginForm'
export { LogoutButton } from './ui/LogoutButton'
export { RegisterForm } from './ui/RegisterForm'
export { StaffApplicationsPanel } from './ui/StaffApplicationsPanel'
