export type StudentStatus = 'active' | 'completed' | 'expelled'

/** Формат обучения студента при зачислении — не путать с AttendanceMode (посещение конкретного урока). */
export type EnrollmentFormat = 'online' | 'offline'

export type StudentParentContacts = {
	name: string
	phone: string
}

/** Полная модель студента (§3.7). Агрегаты (прогресс, допуск, оплата) — не здесь: считаются из других сущностей. */
export type StudentFull = {
	id: string
	fullName: string
	phone: string
	gmail: string
	parentContacts: StudentParentContacts
	login: string
	groupId: string
	status: StudentStatus
	enrollmentFormat: EnrollmentFormat
	/** Дата поступления YYYY-MM-DD */
	enrolledAt: string
	/**
	 * Дата смены статуса на completed / expelled (YYYY-MM-DD).
	 * Пока status === 'active' — null.
	 */
	statusChangedAt: string | null
	/** Дата рождения YYYY-MM-DD; null — не указана. Для карточки дней рождения у ментора/саппорта. */
	birthDate: string | null
	/**
	 * Фото студента как data URL (base64) — нет файлового хранилища, храним строку целиком в моке.
	 * null — фото не загружено, показываются инициалы.
	 */
	avatarUrl: string | null
}

/**
 * Создание: id, enrolledAt и statusChangedAt выдаёт API/мок
 * (как createdAt у урока).
 */
export type CreateStudentInput = Omit<
	StudentFull,
	'id' | 'enrolledAt' | 'statusChangedAt'
>

/** login не меняем через update */
export type UpdateStudentInput = Partial<Omit<StudentFull, 'id' | 'login'>>
