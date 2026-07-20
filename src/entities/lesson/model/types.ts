/** Типы сущности Урок: полная модель и входные данные create/update. */

export type AttendanceStatus = 'present' | 'absent'

export type AttendanceMode = 'online' | 'offline'

export type LessonAttendance = {
	studentId: string
	studentName: string
	status: AttendanceStatus
	mode: AttendanceMode
}

export type LessonRecording = {
	url: string
	uploadedAt: string
	updatedAt: string
}

export type LessonMaterialType = 'zip' | 'photo' | 'link'

export type LessonMaterial = {
	id: string
	name: string
	type: LessonMaterialType
	url: string
}

export type LessonFull = {
	id: string
	groupId: string
	date: string
	timeStart: string
	timeEnd: string
	/** Название урока / темы (задаёт ментор или саппорт). */
	topic: string
	/**
	 * Когда саппорт/ментор создал урок (дата и время).
	 * Формат: YYYY-MM-DDTHH:mm:ss
	 */
	createdAt: string
	recording: LessonRecording | null
	materials: LessonMaterial[]
	attendance: LessonAttendance[]
}

/** id и createdAt выдаёт API/мок при создании */
export type CreateLessonInput = Omit<LessonFull, 'id' | 'createdAt'>

/** createdAt не меняем через update */
export type UpdateLessonInput = Partial<Omit<LessonFull, 'id' | 'createdAt'>>
