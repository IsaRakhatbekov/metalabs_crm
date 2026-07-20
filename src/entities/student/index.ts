export type {
	CreateStudentInput,
	StudentFull,
	StudentParentContacts,
	StudentStatus,
	UpdateStudentInput,
} from './model/types'

export {
	createStudent,
	deleteStudent,
	getStudentById,
	getStudents,
	updateStudent,
} from './api/studentApi'
export { createStudentAction } from './api/createStudentAction'
export { deleteStudentAction } from './api/deleteStudentAction'
export { updateStudentAction } from './api/updateStudentAction'
export { studentsMock } from './api/mocks'
export { StudentCard } from './ui/StudentCard'
