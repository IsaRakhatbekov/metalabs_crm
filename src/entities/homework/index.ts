/** Публичное API сущности Домашнее задание. */

export type {
	CreateHomeworkInput,
	HomeworkAiDraft,
	HomeworkAttempt,
	HomeworkAttemptStatus,
	HomeworkFull,
	HomeworkImage,
	HomeworkSubmission,
	HomeworkSubmissionStatus,
	HomeworkType,
	ReviewHomeworkInput,
	ReturnHomeworkInput,
	SubmitHomeworkInput,
	UpdateHomeworkInput,
} from './model/types'

export type { AdmissionIndicators } from './model/calcAdmissionIndicators'

export {
	createHomework,
	deleteHomework,
	getHomeworkById,
	getHomeworkByLessonId,
	getHomeworks,
	getHomeworksByGroupId,
	reviewHomework,
	returnHomework,
	submitHomework,
	updateHomework,
} from './api/homeworkApi'
export { createHomeworkAction } from './api/createHomeworkAction'
export { reviewHomeworkAction } from './api/reviewHomeworkAction'
export { returnHomeworkAction } from './api/returnHomeworkAction'
export { submitHomeworkAction } from './api/submitHomeworkAction'
export { updateHomeworkAction } from './api/updateHomeworkAction'
export { homeworksMock } from './api/mocks'
export {
	calcAdmissionIndicators,
	DEFAULT_ADMISSION_THRESHOLD,
} from './model/calcAdmissionIndicators'
export {
	calcStudentStudyRisk,
	type StudyRiskLevel,
} from './model/calcStudentStudyRisk'
export { calcMissedHomework } from './model/calcMissedHomework'
export { calcReturnedHomework } from './model/calcReturnedHomework'
export { calcSubmittedHomework } from './model/calcSubmittedHomework'
