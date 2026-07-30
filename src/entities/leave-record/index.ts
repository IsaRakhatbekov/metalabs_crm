/** Публичное API сущности LeaveRecord. */

export type {
	CreateLeaveRecordInput,
	LeaveRecordFull,
	LeaveTargetType,
} from './model/types'

export {
	createLeaveRecord,
	getLeaveRecordByTargetId,
	getLeaveRecords,
	type GetLeaveRecordsParams,
} from './api/leaveRecordApi'

export { leaveRecordsMock } from './api/mocks'
