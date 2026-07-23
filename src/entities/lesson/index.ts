/** Публичное API сущности Урок. */

export type {
	AttendanceMode,
	AttendanceStatus,
	CreateLessonInput,
	LessonAttendance,
	LessonFull,
	LessonMaterial,
	LessonMaterialType,
	LessonRecording,
	UpdateLessonInput,
} from './model/types'

export {
	createLesson,
	getLessonById,
	getLessons,
	getLessonsByGroupId,
	updateLesson,
	updateLessonAttendance,
} from './api/lessonApi'
export type { GetLessonsParams } from './api/lessonApi'
export { createLessonAction } from './api/createLessonAction'
export { updateLessonAction } from './api/updateLessonAction'
export { updateLessonAttendanceAction } from './api/updateLessonAttendanceAction'
export { lessonsMock } from './api/mocks'
export { calcGroupCourseProgress } from './model/calcGroupCourseProgress'
export { calcPlannedLessonsCount } from './model/calcPlannedLessonsCount'
export { calcStudentAttendanceModes } from './model/calcStudentAttendanceModes'
export { calcStudentAttendancePercent } from './model/calcStudentAttendancePercent'
export {
	buildTodayAttendanceQueue,
	isLessonAttendanceMarked,
} from './model/buildTodayAttendanceQueue'
export type {
	AttendanceQueueGroup,
	TodayAttendanceItem,
} from './model/buildTodayAttendanceQueue'
export { AttendanceHub } from './ui/AttendanceHub'
export { LessonCard } from './ui/LessonCard'
export type { LessonCardHomeworkStatus } from './ui/LessonCard'
