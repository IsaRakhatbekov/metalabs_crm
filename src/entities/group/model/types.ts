/** Типы сущности Группа: полная модель и входные данные create/update. */

export type GroupStatus = 'planned' | 'active' | 'completed' | 'archived'

export type GroupMember = {
	id: string
	name: string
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
	students: GroupMember[]
	schedule: GroupSchedule
	/** Сколько уроков за курс — считается при создании из дат и дней недели */
	plannedLessonsCount: number
	/** Аудитория; null если ещё не назначена */
	classroomId: string | null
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
