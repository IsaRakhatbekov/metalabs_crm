/** Моки причин ухода — общий список для студентов и сотрудников. */

import type { LeaveReasonFull } from '../model/types'

export const leaveReasonsMock: LeaveReasonFull[] = [
	{ id: 'reason-1', label: 'По семейным обстоятельствам' },
	{ id: 'reason-2', label: 'По работе' },
]
