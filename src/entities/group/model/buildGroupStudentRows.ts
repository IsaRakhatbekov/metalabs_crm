/** Строки таблицы студентов группы с успеваемостью и планом оплаты. */

import {
	calcStudentScores,
	type HomeworkFull,
	type ScoreCounts,
} from '@/entities/homework'
import {
	calcStudentAttendanceCounts,
	calcStudentAttendancePercent,
	type AttendanceCounts,
	type LessonFull,
} from '@/entities/lesson'
import {
	resolveEffectivePaymentAmount,
	type PaymentFull,
} from '@/entities/payment'
import type { StudentFull, StudentStatus } from '@/entities/student'

export type GroupStudentRow = {
	studentId: string
	fullName: string
	status: StudentStatus
	attendancePercent: number
	homeworkPercent: number
	examPercent: number
	attendanceCounts: AttendanceCounts
	homeworkCounts: ScoreCounts
	examCounts: ScoreCounts
	/** Актуальная плановая сумма в месяц; null — нет профиля оплаты */
	monthlyAmount: number | null
}

export type BuildGroupStudentRowsOptions = {
	payments?: PaymentFull[]
	groupPrice?: number | null
}

export function buildGroupStudentRows(
	students: StudentFull[],
	lessons: LessonFull[],
	homeworks: HomeworkFull[],
	options: BuildGroupStudentRowsOptions = {},
): GroupStudentRow[] {
	const { payments = [], groupPrice = null } = options
	const paymentByStudentId = new Map(
		payments.map(payment => [payment.studentId, payment]),
	)

	return students
		.slice()
		.sort((a, b) => a.fullName.localeCompare(b.fullName, 'ru'))
		.map(student => {
			const attendancePercent = calcStudentAttendancePercent(
				student.id,
				lessons,
			)
			const attendanceCounts = calcStudentAttendanceCounts(student.id, lessons)
			const scores = calcStudentScores(student.id, attendancePercent, homeworks)
			const payment = paymentByStudentId.get(student.id)
			const monthlyAmount = payment
				? resolveEffectivePaymentAmount(
						payment,
						groupPrice,
						payment.nextPlannedDate,
					).amount
				: null

			return {
				studentId: student.id,
				fullName: student.fullName,
				status: student.status,
				attendancePercent: scores.attendancePercent,
				homeworkPercent: scores.homeworkPercent,
				examPercent: scores.examPercent,
				attendanceCounts,
				homeworkCounts: scores.homeworkCounts,
				examCounts: scores.examCounts,
				monthlyAmount,
			}
		})
}
