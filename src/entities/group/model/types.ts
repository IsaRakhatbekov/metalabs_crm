/** Типы сущности Группа: полная модель и входные данные create/update. */

import type { EnrollmentFormat, StudentStatus } from '@/entities/student'

export type GroupStatus = 'planned' | 'active' | 'completed' | 'archived'

export type GroupMember = {
	id: string
	name: string
}

/**
 * Студент в составе группы — тот же {id,name}, что и GroupMember у mentor/support,
 * но со статусом: отчисленных (status !== 'active') не убираем из состава (история
 * группы не теряется), а фильтруют по статусу те места, которым нужен именно
 * текущий актив (счётчики, дефолтные получатели ДЗ, очередь посещаемости).
 */
export type GroupStudentMember = GroupMember & {
	status: StudentStatus
}

export type GroupDates = {
	start: string
	end: string
}

export type GroupSchedule = {
	days: string[]
	time: string
}

export type GroupFull = {
	id: string
	name: string
	/** Код для регистрации студента в группу */
	code: string
	dates: GroupDates
	status: GroupStatus
	mentor: GroupMember
	support: GroupMember
	students: GroupStudentMember[]
	schedule: GroupSchedule
	/** Сколько уроков за курс — считается при создании из дат и дней недели */
	plannedLessonsCount: number
	/** Аудитория; null если ещё не назначена или группа полностью на онлайне */
	classroomId: string | null
	/**
	 * Формат обучения группы (обычно офлайн, ближе к концу курса менеджер
	 * часто переводит группу на онлайн — например, на стажировке). Переход в
	 * 'online' обнуляет classroomId, аудитория освобождается для других групп.
	 */
	format: EnrollmentFormat
	/** Ежемесячная оплата группы, сом (плановая сумма для студентов группы) */
	price: number
}

/** Код и plannedLessonsCount выдаёт сервер/мок при создании */
export type CreateGroupInput = Omit<GroupFull, 'id' | 'code' | 'plannedLessonsCount'>

/** Код группы не меняем через update */
export type UpdateGroupInput = Partial<Omit<GroupFull, 'id' | 'code'>>

/** Урезанный вид для студента — без id и status */
export type StudentGroupView = {
	name: string
	schedule: GroupSchedule
	mentor: GroupMember
	support: GroupMember
}
