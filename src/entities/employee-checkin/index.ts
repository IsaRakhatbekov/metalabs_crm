export type { EmployeeCheckInFull, EmployeeCheckInStatus } from './model/types'
export { LATE_THRESHOLD_MINUTES, MISSING_THRESHOLD_MINUTES } from './model/types'

export type { MissingCheckIn, RequiredCheckIn } from './model/detectMissingCheckIns'
export { detectMissingCheckIns } from './model/detectMissingCheckIns'

export { buildLatestCheckInByLessonId } from './model/buildLatestCheckInByLessonId'

export {
	missingCheckInKey,
	wasMissingCheckInNotified,
	markMissingCheckInNotified,
} from './model/missingCheckInNotifyTracker'

export { getEmployeeCheckIns } from './api/employeeCheckInApi'
export {
	createCheckInAction,
	type CreateCheckInInput,
	type CreateCheckInResult,
} from './api/createCheckInAction'

export { CheckInButton } from './ui/CheckInButton'
export { EmployeeAttendanceReport } from './ui/EmployeeAttendanceReport'
