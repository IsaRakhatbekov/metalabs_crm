/** Моки уроков: по одному уроку на каждый день расписания группы. */

import type { LessonAttendance, LessonFull } from '../model/types'

const WEEKDAY_INDEX: Record<string, number> = {
	sun: 0,
	mon: 1,
	tue: 2,
	wed: 3,
	thu: 4,
	fri: 5,
	sat: 6,
}

type GroupLessonSeed = {
	groupId: string
	startDate: string
	endDate: string
	days: string[]
	timeStart: string
	timeEnd: string
	students: { id: string; name: string }[]
}

const GROUP_SEEDS: GroupLessonSeed[] = [
	{
		groupId: 'group-1',
		startDate: '2026-02-01',
		endDate: '2026-09-30',
		days: ['mon', 'wed', 'fri'],
		timeStart: '18:00',
		timeEnd: '19:30',
		students: [
			{ id: 'user-st1', name: 'Нурлан Асанов' },
			{ id: 'user-st2', name: 'Айгерим Бекова' },
			{ id: 'user-st3', name: 'Данияр Осмонов' },
			{ id: 'user-st10', name: 'Эльмира Жакшылыкова' },
			{ id: 'user-st11', name: 'Арсен Маматов' },
		],
	},
	{
		groupId: 'group-2',
		startDate: '2026-07-01',
		endDate: '2026-12-15',
		days: ['tue', 'thu', 'sat'],
		timeStart: '10:00',
		timeEnd: '11:30',
		students: [
			{ id: 'user-st4', name: 'Бекзат Садыков' },
			{ id: 'user-st5', name: 'Жанна Турдубекова' },
			{ id: 'user-st12', name: 'Мира Кубанычбекова' },
			{ id: 'user-st13', name: 'Санжар Ибраимов' },
		],
	},
	{
		groupId: 'group-3',
		startDate: '2025-09-01',
		endDate: '2026-02-28',
		days: ['mon', 'wed'],
		timeStart: '14:00',
		timeEnd: '15:30',
		students: [
			{ id: 'user-st6', name: 'Тимур Каримов' },
			{ id: 'user-st7', name: 'Айнура Сейтбекова' },
			{ id: 'user-st8', name: 'Олег Смирнов' },
			{ id: 'user-st9', name: 'Камила Юсупова' },
			{ id: 'user-st14', name: 'Лейла Абдыразакова' },
			{ id: 'user-st15', name: 'Дастан Чолпонбаев' },
		],
	},
	{
		groupId: 'group-4',
		startDate: '2026-06-01',
		endDate: '2026-11-30',
		days: ['tue', 'thu', 'sat'],
		timeStart: '16:00',
		timeEnd: '17:30',
		students: [
			{ id: 'user-st16', name: 'Айзада Нурбекова' },
			{ id: 'user-st17', name: 'Максим Петров' },
			{ id: 'user-st18', name: 'Алина Садыкова' },
			{ id: 'user-st19', name: 'Эмир Токтогулов' },
		],
	},
]

function parseDate(value: string): Date {
	const [year, month, day] = value.split('-').map(Number)
	return new Date(year, month - 1, day)
}

function formatDate(date: Date): string {
	const y = date.getFullYear()
	const m = String(date.getMonth() + 1).padStart(2, '0')
	const d = String(date.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

function listLessonDates(startDate: string, endDate: string, days: string[]): string[] {
	const allowed = new Set(
		days.map(day => WEEKDAY_INDEX[day]).filter((index): index is number => index !== undefined),
	)
	const dates: string[] = []
	const cursor = parseDate(startDate)
	const end = parseDate(endDate)

	while (cursor <= end) {
		if (allowed.has(cursor.getDay())) {
			dates.push(formatDate(cursor))
		}
		cursor.setDate(cursor.getDate() + 1)
	}

	return dates
}

const TOPICS_BY_GROUP: Record<string, string[]> = {
	'group-1': [
		'Ознакомление',
		'Теги HTML',
		'Семантика и структура',
		'CSS: селекторы',
		'CSS: Flexbox',
		'CSS: Grid',
		'Адаптивная вёрстка',
		'JavaScript: основы',
		'Массивы и объекты',
		'DOM и события',
		'Функции и замыкания',
		'Асинхронность',
		'React: компоненты',
		'React: состояние',
		'React: эффекты',
		'React: формы',
		'Роутинг',
		'Работа с API',
		'Состояние приложения',
		'Проект: сборка лендинга',
		'Проект: личный кабинет',
		'Оптимизация и деплой',
		'Code review практики',
		'Итоговый проект',
	],
	'group-2': [
		'Введение в Python',
		'Типы и переменные',
		'Условия и циклы',
		'Функции',
		'Списки и словари',
		'ООП: классы',
		'Работа с файлами',
		'Модули и пакеты',
		'Основы SQL',
		'API и запросы',
		'Flask: основы',
		'Авторизация',
		'Тесты',
		'Деплой проекта',
	],
	'group-3': [
		'Введение в UX/UI',
		'Исследование пользователей',
		'User Flow',
		'Wireframes',
		'Типографика',
		'Цвет и контраст',
		'Компоненты UI',
		'Figma: автолейауты',
		'Прототипирование',
		'Портфолио-кейс',
	],
	'group-4': [
		'React: повтор компонентов',
		'Hooks: useState / useEffect',
		'Кастомные хуки',
		'Контекст и провайдеры',
		'React Router',
		'Формы и валидация',
		'Запросы к API',
		'Состояние: паттерны',
		'UI-библиотеки',
		'Тестирование компонентов',
		'Сборка и Vite',
		'Деплой на Vercel',
		'Проект: дашборд',
		'Code review',
	],
}

/** Фаза волны по группе — графики выглядят по-разному, но плавно. */
const ATTENDANCE_WAVE_PHASE: Record<string, number> = {
	'group-1': 0.25,
	'group-2': 1.35,
	'group-3': 2.4,
	'group-4': 0.85,
}

/**
 * Посещаемость «волной» 50–100%: плавная синусоида + ротация пропусков,
 * чтобы % на графике был красивый, а у студентов не уезжала статистика.
 */
function buildAttendance(
	students: { id: string; name: string }[],
	lessonIndex: number,
	groupId: string,
): LessonAttendance[] {
	if (students.length === 0) return []

	const phase = ATTENDANCE_WAVE_PHASE[groupId] ?? 0
	const wave = (Math.sin(lessonIndex * 0.55 + phase) + 1) / 2
	const presentRatio = 0.5 + wave * 0.5
	const presentCount = Math.min(
		students.length,
		Math.max(1, Math.round(students.length * presentRatio)),
	)

	const start = lessonIndex % students.length
	const presentIds = new Set<string>()
	for (let i = 0; i < presentCount; i += 1) {
		presentIds.add(students[(start + i) % students.length]!.id)
	}

	return students.map((student, studentIndex) => {
		const isPresent = presentIds.has(student.id)

		return {
			studentId: student.id,
			studentName: student.name,
			status: isPresent ? 'present' : 'absent',
			mode: isPresent
				? studentIndex % 2 === 0
					? 'offline'
					: 'online'
				: 'offline',
		}
	})
}

/** YYYY-MM-DDTHH:mm:ss — порядок создания в моках, не дата занятия. */
function mockCreatedAt(
	startDate: string,
	timeStart: string,
	index: number,
): string {
	const [hours, minutes] = timeStart.split(':').map(Number)
	const created = new Date(`${startDate}T00:00:00`)
	created.setHours(hours ?? 0, (minutes ?? 0) + index, 0, 0)

	const y = created.getFullYear()
	const mo = String(created.getMonth() + 1).padStart(2, '0')
	const d = String(created.getDate()).padStart(2, '0')
	const h = String(created.getHours()).padStart(2, '0')
	const mi = String(created.getMinutes()).padStart(2, '0')
	const s = String(created.getSeconds()).padStart(2, '0')
	return `${y}-${mo}-${d}T${h}:${mi}:${s}`
}

function buildLessonsForGroup(seed: GroupLessonSeed): LessonFull[] {
	const dates = listLessonDates(seed.startDate, seed.endDate, seed.days)
	const topics = TOPICS_BY_GROUP[seed.groupId] ?? []
	const today = formatDate(new Date())

	return dates.map((date, index) => {
		const isPast = date < today
		const isPastOrToday = date <= today

		return {
			id: `${seed.groupId}-lesson-${index + 1}`,
			groupId: seed.groupId,
			date,
			timeStart: seed.timeStart,
			timeEnd: seed.timeEnd,
			topic: topics[index % Math.max(topics.length, 1)] ?? `Тема ${index + 1}`,
			/**
			 * Момент создания ≠ дата занятия: уроки «созданы» по порядку
			 * от старта курса (+index минут), иначе будущие даты съедают
			 * реальный now при сортировке списка.
			 */
			createdAt: mockCreatedAt(seed.startDate, seed.timeStart, index),
			recording: isPastOrToday
				? {
						url: 'https://www.youtube.com/watch?v=PkZNo7MFNFg',
						uploadedAt: date,
						updatedAt: date,
					}
				: null,
			materials: isPastOrToday
				? [
						{
							id: `${seed.groupId}-mat-${index + 1}-zip`,
							name: `lesson-${index + 1}-project.zip`,
							type: 'zip' as const,
							url: '/mocks/materials.zip',
						},
						{
							id: `${seed.groupId}-mat-${index + 1}-link-1`,
							name: 'Презентация урока',
							type: 'link' as const,
							url: 'https://www.notion.so',
						},
						{
							id: `${seed.groupId}-mat-${index + 1}-link-2`,
							name: 'Чек-лист по теме',
							type: 'link' as const,
							url: 'https://developer.mozilla.org',
						},
					]
				: [],
			/** Сегодня и будущее — пусто: саппорт отмечает с дефолта «пропуск». */
			attendance: isPast
				? buildAttendance(seed.students, index, seed.groupId)
				: [],
		}
	})
}

export const lessonsMock: LessonFull[] = GROUP_SEEDS.flatMap(buildLessonsForGroup)
