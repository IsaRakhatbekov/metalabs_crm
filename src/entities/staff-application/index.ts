/** Публичное API сущности StaffApplication. */

export type {
	CreateStaffApplicationInput,
	StaffApplication,
	StaffApplicationRole,
	StaffApplicationStatus,
} from './model/types'

export {
	createStaffApplication,
	getStaffApplicationById,
	getStaffApplications,
	updateStaffApplication,
} from './api/staffApplicationApi'

export { staffApplicationsMock } from './api/mocks'
