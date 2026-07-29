/** Строки таблицы студентов группы с уровнем риска и планом оплаты. */

import {
	calcAdmissionIndicators,
	calcStudentStudyRisk,
	DEFAULT_ADMISSION_THRESHOLD,
	type HomeworkFull,
	type StudyRiskLevel,
} from '@/entities/homework'
import {
	calcStudentAttendancePercent,
	type LessonFull,
} from '@/entities/lesson'
import {
	resolveEffectivePaymentAmount,
	type PaymentFull,
} from '@/entities/payment'
import type { StudentFull } from '@/entities/student'

const RISK_LABEL: Record<StudyRiskLevel, string> = {
	ok: 'Норма',
	struggling: 'Хромает',
	critical: 'Плохо',
}

export type GroupStudentRow = {
	studentId: string
	fullName: string
	attendancePercent: number
	homeworkPercent: number
	examPercent: number
	level: StudyRiskLevel
	levelLabel: string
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
			const admission = calcAdmissionIndicators(
				student.id,
				attendancePercent,
				homeworks,
				DEFAULT_ADMISSION_THRESHOLD,
			)
			const level = calcStudentStudyRisk(admission)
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
				attendancePercent: admission.attendancePercent,
				homeworkPercent: admission.homeworkPercent,
				examPercent: admission.examPercent,
				level,
				levelLabel: RISK_LABEL[level],
				monthlyAmount,
			}
		})
}
