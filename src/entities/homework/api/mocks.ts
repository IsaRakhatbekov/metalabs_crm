/** Моки домашних заданий для групп. */

import { lessonsMock } from '@/entities/lesson/api/mocks'
import type {
	HomeworkAttempt,
	HomeworkCode,
	HomeworkFull,
	HomeworkSubmission,
} from '../model/types'

/** Ментор группы 1 — проверяет ДЗ в моках. */
const REVIEWER_G1 = 'user-m1'

function htmlCode(value: string): HomeworkCode {
	return { html: value, css: '', js: '' }
}

function cssCode(value: string): HomeworkCode {
	return { html: '', css: value, js: '' }
}

function jsCode(value: string): HomeworkCode {
	return { html: '', css: '', js: value }
}

function notSubmitted(studentId: string): HomeworkSubmission {
	return {
		studentId,
		status: 'not_submitted',
		code: null,
		submittedAt: null,
		score: null,
		feedback: null,
		reviewedAt: null,
		reviewedBy: null,
		attempts: [],
	}
}

function onReview(
	studentId: string,
	code: HomeworkCode,
	submittedAt: string,
): HomeworkSubmission {
	const attempt: HomeworkAttempt = {
		version: 1,
		code,
		submittedAt,
		status: 'on_review',
		feedback: null,
		score: null,
		reviewedAt: null,
		reviewedBy: null,
	}

	return {
		studentId,
		status: 'on_review',
		code,
		submittedAt,
		score: null,
		feedback: null,
		reviewedAt: null,
		reviewedBy: null,
		attempts: [attempt],
	}
}

function accepted(
	studentId: string,
	code: HomeworkCode,
	submittedAt: string,
	score: number,
	feedback: string,
	reviewedAt: string,
): HomeworkSubmission {
	const attempt: HomeworkAttempt = {
		version: 1,
		code,
		submittedAt,
		status: 'accepted',
		feedback,
		score,
		reviewedAt,
		reviewedBy: REVIEWER_G1,
	}

	return {
		studentId,
		status: 'accepted',
		code,
		submittedAt,
		score,
		feedback,
		reviewedAt,
		reviewedBy: REVIEWER_G1,
		attempts: [attempt],
	}
}

function returned(
	studentId: string,
	code: HomeworkCode,
	submittedAt: string,
	feedback: string,
	reviewedAt: string,
): HomeworkSubmission {
	const attempt: HomeworkAttempt = {
		version: 1,
		code,
		submittedAt,
		status: 'returned',
		feedback,
		score: null,
		reviewedAt,
		reviewedBy: REVIEWER_G1,
	}

	return {
		studentId,
		status: 'returned',
		code,
		submittedAt,
		score: null,
		feedback,
		reviewedAt,
		reviewedBy: REVIEWER_G1,
		attempts: [attempt],
	}
}

/** Сначала вернули, потом приняли со второй попытки. */
function acceptedAfterReturn(
	studentId: string,
	firstCode: HomeworkCode,
	firstSubmittedAt: string,
	returnFeedback: string,
	returnReviewedAt: string,
	secondCode: HomeworkCode,
	secondSubmittedAt: string,
	score: number,
	acceptFeedback: string,
	acceptReviewedAt: string,
): HomeworkSubmission {
	const attempt1: HomeworkAttempt = {
		version: 1,
		code: firstCode,
		submittedAt: firstSubmittedAt,
		status: 'returned',
		feedback: returnFeedback,
		score: null,
		reviewedAt: returnReviewedAt,
		reviewedBy: REVIEWER_G1,
	}
	const attempt2: HomeworkAttempt = {
		version: 2,
		code: secondCode,
		submittedAt: secondSubmittedAt,
		status: 'accepted',
		feedback: acceptFeedback,
		score,
		reviewedAt: acceptReviewedAt,
		reviewedBy: REVIEWER_G1,
	}

	return {
		studentId,
		status: 'accepted',
		code: secondCode,
		submittedAt: secondSubmittedAt,
		score,
		feedback: acceptFeedback,
		reviewedAt: acceptReviewedAt,
		reviewedBy: REVIEWER_G1,
		attempts: [attempt1, attempt2],
	}
}

const HOMEWORK_WAVE_PHASE: Record<string, number> = {
	'group-1': 1.1,
	'group-2': 2.0,
	'group-3': 0.4,
	'group-4': 1.7,
}

function todayValue(): string {
	const now = new Date()
	const y = now.getFullYear()
	const m = String(now.getMonth() + 1).padStart(2, '0')
	const d = String(now.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

function addDays(value: string, days: number): string {
	const [year, month, day] = value.split('-').map(Number)
	const date = new Date(year, month - 1, day)
	date.setDate(date.getDate() + days)
	const y = date.getFullYear()
	const m = String(date.getMonth() + 1).padStart(2, '0')
	const d = String(date.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

/**
 * ДЗ «волной» для уроков без ручных моков — чтобы график саппорта
 * (посещаемость + сдача ДЗ) был плавным. Ручные hw-1…hw-10 не трогаем.
 */
function studentsFromLessons(
	groupId: string,
): { id: string; name: string }[] {
	const lesson = lessonsMock.find(
		item => item.groupId === groupId && item.attendance.length > 0,
	)
	if (!lesson) return []

	return lesson.attendance.map(item => ({
		id: item.studentId,
		name: item.studentName,
	}))
}

function buildWaveHomeworks(
	existingLessonIds: Set<string>,
): HomeworkFull[] {
	const today = todayValue()
	const items: HomeworkFull[] = []
	const groupIds = [...new Set(lessonsMock.map(lesson => lesson.groupId))]

	for (const groupId of groupIds) {
		const students = studentsFromLessons(groupId)
		if (students.length === 0) continue

		const phase = HOMEWORK_WAVE_PHASE[groupId] ?? 0
		const pastLessons = lessonsMock
			.filter(
				lesson =>
					lesson.groupId === groupId &&
					lesson.date < today &&
					!existingLessonIds.has(lesson.id),
			)
			.sort((a, b) => a.date.localeCompare(b.date))
			.slice(-16)

		pastLessons.forEach((lesson, index) => {
			const wave = (Math.sin(index * 0.55 + phase) + 1) / 2
			/** 65–100%: волна на графике есть, но без лавины «просрочено». */
			const submitRatio = 0.65 + wave * 0.35
			const submitCount = Math.min(
				students.length,
				Math.max(1, Math.round(students.length * submitRatio)),
			)
			const start = index % students.length
			const submittedIds = new Set<string>()
			for (let i = 0; i < submitCount; i += 1) {
				submittedIds.add(students[(start + i) % students.length]!.id)
			}

			const dueAt = addDays(lesson.date, 5)
			const reviewedAt = addDays(lesson.date, 3)

			items.push({
				id: `hw-wave-${lesson.id}`,
				groupId,
				lessonId: lesson.id,
				title: `ДЗ: ${lesson.topic}`,
				description: `Домашнее задание по теме «${lesson.topic}».`,
				images: [],
				assignedStudentIds: null,
				dueAt,
				type: 'regular',
				maxScore: 100,
				createdAt: lesson.date,
				updatedAt: reviewedAt,
				aiDraft: null,
				submissions: students.map(student => {
					if (!submittedIds.has(student.id)) {
						return notSubmitted(student.id)
					}

					return accepted(
						student.id,
						jsCode(`// solution for ${lesson.topic}`),
						addDays(lesson.date, 2),
						80 + ((index + student.id.length) % 16),
						'Принято.',
						reviewedAt,
					)
				}),
			})
		})
	}

	return items
}

const handcraftedHomeworks: HomeworkFull[] = [
	{
		id: 'hw-1',
		groupId: 'group-1',
		lessonId: 'group-1-lesson-1',
		title: 'HTML: первая вёрстка',
		description: 'Сверстать лендинг по макету.',
		assignedStudentIds: null,
		dueAt: '2026-03-01',
		type: 'regular',
		maxScore: 100,
		createdAt: '2026-02-20',
		updatedAt: '2026-03-01',
		aiDraft: null,
		images: [],
		submissions: [
			accepted(
				'user-st1',
				htmlCode('<h1>MetaLabs</h1>\n<p>Лендинг готов</p>'),
				'2026-02-28',
				100,
				'Отличная вёрстка, всё по макету.',
				'2026-03-01',
			),
			acceptedAfterReturn(
				'user-st2',
				htmlCode('<h1>Hi</h1>'),
				'2026-02-25',
				'Нет секций hero и footer — доработайте.',
				'2026-02-26',
				htmlCode('<header>Hero</header>\n<footer>MetaLabs</footer>'),
				'2026-02-27',
				90,
				'Уже хорошо, мелкие замечания по отступам.',
				'2026-02-28',
			),
			notSubmitted('user-st3'),
		],
	},
	{
		id: 'hw-2',
		groupId: 'group-1',
		lessonId: 'group-1-lesson-2',
		title: 'CSS: Flexbox',
		description: 'Сверстать сетку на flex.',
		assignedStudentIds: null,
		dueAt: '2026-03-15',
		type: 'regular',
		maxScore: 100,
		createdAt: '2026-03-05',
		updatedAt: '2026-03-15',
		aiDraft: null,
		images: [],
		submissions: [
			returned(
				'user-st1',
				cssCode('.row { display: block; }'),
				'2026-03-14',
				'Нужен display: flex и gap между колонками. Переделайте.',
				'2026-03-15',
			),
			onReview(
				'user-st2',
				cssCode('.row { display: flex; gap: 16px; }'),
				'2026-03-15',
			),
			accepted(
				'user-st3',
				cssCode('.row { display: flex; justify-content: space-between; }'),
				'2026-03-13',
				95,
				'Сетка собрана правильно.',
				'2026-03-14',
			),
		],
	},
	{
		id: 'hw-3',
		groupId: 'group-1',
		lessonId: 'group-1-lesson-3',
		title: 'JavaScript: основы',
		description: 'Решить задачи по массивам и объектам.',
		assignedStudentIds: null,
		dueAt: '2026-04-01',
		type: 'regular',
		maxScore: 100,
		createdAt: '2026-03-20',
		updatedAt: '2026-04-01',
		aiDraft: null,
		images: [],
		submissions: [
			notSubmitted('user-st1'),
			accepted(
				'user-st2',
				jsCode('const unique = (arr) => [...new Set(arr)]'),
				'2026-03-30',
				88,
				'Решения рабочие, не хватает пары краевых случаев.',
				'2026-03-31',
			),
			notSubmitted('user-st3'),
		],
	},
	{
		id: 'hw-4',
		groupId: 'group-1',
		lessonId: 'group-1-lesson-4',
		title: 'React: компоненты',
		description: 'Собрать форму на компонентах.',
		assignedStudentIds: null,
		dueAt: '2026-05-01',
		type: 'regular',
		maxScore: 100,
		createdAt: '2026-04-15',
		updatedAt: '2026-04-28',
		aiDraft: null,
		images: [],
		submissions: [
			notSubmitted('user-st1'),
			notSubmitted('user-st2'),
			onReview(
				'user-st3',
				jsCode('export function Form() {\n  return <form />\n}'),
				'2026-04-28',
			),
		],
	},
	{
		id: 'hw-5',
		groupId: 'group-1',
		lessonId: 'group-1-lesson-5',
		title: 'Экзамен: Frontend midterm',
		description: 'Итоговый экзамен по модулю.',
		assignedStudentIds: null,
		dueAt: '2026-06-01',
		type: 'exam',
		maxScore: 100,
		createdAt: '2026-05-20',
		updatedAt: '2026-06-01',
		aiDraft: null,
		images: [],
		submissions: [
			accepted(
				'user-st1',
				jsCode('// midterm solution\nfunction App() { return null }'),
				'2026-05-30',
				96,
				'Сильная работа, экзамен сдан.',
				'2026-06-01',
			),
			accepted(
				'user-st2',
				jsCode('// midterm\nconst App = () => null'),
				'2026-05-31',
				92,
				'Хорошо, пара недочётов по структуре.',
				'2026-06-01',
			),
			returned(
				'user-st3',
				jsCode('// TODO'),
				'2026-05-29',
				'Сдана заготовка без решения. Нужна полная реализация.',
				'2026-05-30',
			),
		],
	},
	{
		id: 'hw-6',
		groupId: 'group-1',
		lessonId: 'group-1-lesson-6',
		title: 'TypeScript: типы',
		description: 'Описать типы для учебного API.',
		assignedStudentIds: null,
		dueAt: '2026-07-01',
		type: 'regular',
		maxScore: 100,
		createdAt: '2026-06-15',
		updatedAt: '2026-06-15',
		aiDraft: null,
		images: [],
		submissions: [
			notSubmitted('user-st1'),
			notSubmitted('user-st2'),
			notSubmitted('user-st3'),
		],
	},
	{
		id: 'hw-7',
		groupId: 'group-1',
		lessonId: 'group-1-lesson-7',
		title: 'SCSS Modules',
		description: 'Перевести стили на modules.',
		assignedStudentIds: null,
		dueAt: '2026-07-20',
		type: 'regular',
		maxScore: 100,
		createdAt: '2026-07-01',
		updatedAt: '2026-07-01',
		aiDraft: null,
		images: [],
		submissions: [
			notSubmitted('user-st1'),
			notSubmitted('user-st2'),
			notSubmitted('user-st3'),
		],
	},
	{
		id: 'hw-8',
		groupId: 'group-1',
		lessonId: 'group-1-lesson-8',
		title: 'FSD: структура',
		description: 'Разложить проект по слоям FSD.',
		assignedStudentIds: null,
		dueAt: '2026-08-01',
		type: 'regular',
		maxScore: 100,
		createdAt: '2026-07-15',
		updatedAt: '2026-07-15',
		aiDraft: null,
		images: [],
		submissions: [
			notSubmitted('user-st1'),
			notSubmitted('user-st2'),
			notSubmitted('user-st3'),
		],
	},
	{
		id: 'hw-9',
		groupId: 'group-1',
		lessonId: 'group-1-lesson-9',
		title: 'API: fetch',
		description: 'Подключить мок-API к страницам.',
		assignedStudentIds: null,
		dueAt: '2026-08-15',
		type: 'regular',
		maxScore: 100,
		createdAt: '2026-08-01',
		updatedAt: '2026-08-01',
		aiDraft: null,
		images: [],
		submissions: [
			notSubmitted('user-st1'),
			notSubmitted('user-st2'),
			notSubmitted('user-st3'),
		],
	},
	{
		id: 'hw-10',
		groupId: 'group-1',
		lessonId: 'group-1-lesson-10',
		title: 'Итоговое ДЗ',
		description: 'Собрать мини-приложение.',
		assignedStudentIds: null,
		dueAt: '2026-09-01',
		type: 'regular',
		maxScore: 100,
		createdAt: '2026-08-20',
		updatedAt: '2026-08-20',
		aiDraft: null,
		images: [],
		submissions: [
			notSubmitted('user-st1'),
			notSubmitted('user-st2'),
			notSubmitted('user-st3'),
		],
	},
]

const handcraftedLessonIds = new Set(
	handcraftedHomeworks
		.map(item => item.lessonId)
		.filter((id): id is string => Boolean(id)),
)

export const homeworksMock: HomeworkFull[] = [
	...handcraftedHomeworks,
	...buildWaveHomeworks(handcraftedLessonIds),
]
