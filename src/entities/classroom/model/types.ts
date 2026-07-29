/** Аудитория — справочник директора. */

export type ClassroomFull = {
	id: string
	/** Название или номер, например «Ауд. 1» */
	name: string
}

export type CreateClassroomInput = Omit<ClassroomFull, 'id'>

export type UpdateClassroomInput = Partial<CreateClassroomInput>
