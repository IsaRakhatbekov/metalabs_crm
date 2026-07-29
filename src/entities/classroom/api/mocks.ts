/** Моки аудиторий. Привязки к группам — в entities/group/api/mocks (classroomId). */

import type { ClassroomFull } from '../model/types'

export const classroomsMock: ClassroomFull[] = [
	{ id: 'room-1', name: 'Ауд. 1' },
	{ id: 'room-2', name: 'Ауд. 2' },
	{ id: 'room-3', name: 'Ауд. 3' },
]
