/** Публичное API сущности Домашнее задание. */

export type {
	CreateHomeworkInput,
	HomeworkAiDraft,
	HomeworkAttempt,
	HomeworkAttemptStatus,
	HomeworkCode,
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

export { buildPreviewDocument } from './model/buildPreviewDocument'
export type {
	PreviewConsoleLevel,
	PreviewConsoleMessage,
} from './model/parsePreviewConsoleMessage'
export { parsePreviewConsoleMessage } from './model/parsePreviewConsoleMessage'

export type { ScoreCounts, StudentScores } from './model/calcStudentScores'

export type { GradeLevel } from './model/gradeLevels'
export {
	GRADE_LEVEL_LABEL,
	GRADE_LEVELS,
	gradeLevelForScore,
	scoreForGradeLevel,
} from './model/gradeLevels'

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
export { calcStudentScores } from './model/calcStudentScores'
export { calcMissedHomework } from './model/calcMissedHomework'
export { calcReturnedHomework } from './model/calcReturnedHomework'
export { calcSubmittedHomework } from './model/calcSubmittedHomework'
