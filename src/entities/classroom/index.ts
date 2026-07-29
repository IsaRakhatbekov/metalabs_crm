/** Публичное API сущности Classroom. */

export type {
	ClassroomFull,
	CreateClassroomInput,
	UpdateClassroomInput,
} from './model/types'

export {
	createClassroom,
	deleteClassroom,
	getClassroomById,
	getClassrooms,
	updateClassroom,
} from './api/classroomApi'

export {
	createClassroomAction,
	deleteClassroomAction,
	updateClassroomAction,
} from './api/classroomActions'

export { classroomsMock } from './api/mocks'
