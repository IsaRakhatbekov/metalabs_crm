/** Публичное API сущности «Отсутствие/замена сотрудника». */

export type { AbsenceRecordFull, AbsenceType, CreateAbsenceRecordInput } from './model/types'

export {
	absencesInMonth,
	buildDeductionsByEmployeeId,
	buildExtraLessonsByEmployeeId,
	sumDeductionInMonth,
	sumExtraLessonsInMonth,
	sumSubstituteBonusInMonth,
} from './model/calcAbsenceDeduction'

export {
	createAbsenceRecord,
	deleteAbsenceRecord,
	getAbsenceRecords,
} from './api/employeeAttendanceApi'
export type { GetAbsenceRecordsParams } from './api/employeeAttendanceApi'

export {
	createAbsenceRecordAction,
	deleteAbsenceRecordAction,
} from './api/employeeAttendanceActions'
export type { CreateAbsenceRecordActionResult } from './api/employeeAttendanceActions'

export { LogExtraLessonButton } from './ui/LogExtraLessonButton'
