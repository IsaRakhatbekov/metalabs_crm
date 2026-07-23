/** Посещаемость саппорта: сегодня отметить + все группы. */

import { getGroups } from '@/entities/group'
import {
	AttendanceHub,
	buildTodayAttendanceQueue,
	getLessons,
} from '@/entities/lesson'

/** Пока нет авторизации — фиксированный саппорт из моков. */
const CURRENT_SUPPORT_ID = 'user-s1'

function todayValue(): string {
	const now = new Date()
	const y = now.getFullYear()
	const m = String(now.getMonth() + 1).padStart(2, '0')
	const d = String(now.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

export default async function SupportAttendancePage() {
	const today = todayValue()
	const [myGroups, lessonsToday] = await Promise.all([
		getGroups({ supportId: CURRENT_SUPPORT_ID }),
		getLessons({ date: today }),
	])

	const todayItems = buildTodayAttendanceQueue(myGroups, lessonsToday)

	return (
		<AttendanceHub
			basePath='/support/attendance'
			todayItems={todayItems}
			groups={myGroups}
		/>
	)
}
