/** Посещаемость саппорта: сегодня отметить + все группы. */

import { buildLatestCheckInByLessonId, getEmployeeCheckIns } from '@/entities/employee-checkin'
import { getGroups } from '@/entities/group'
import {
	AttendanceHub,
	buildTodayAttendanceQueue,
	calcGroupAttendanceStats,
	getLessons,
} from '@/entities/lesson'
import { getCurrentUser } from '@/features/auth'

function todayValue(): string {
	const now = new Date()
	const y = now.getFullYear()
	const m = String(now.getMonth() + 1).padStart(2, '0')
	const d = String(now.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

export default async function SupportAttendancePage() {
	const today = todayValue()
	const user = await getCurrentUser()
	const [myGroups, lessons, myCheckIns] = await Promise.all([
		getGroups({ supportId: user?.profileId ?? '' }),
		getLessons(),
		getEmployeeCheckIns({ employeeId: user?.profileId ?? '', date: today }),
	])

	const lessonsToday = lessons.filter(lesson => lesson.date === today)
	const activeRosterGroups = myGroups.map(group => ({
		...group,
		students: group.students.filter(student => student.status === 'active'),
	}))
	const todayItems = buildTodayAttendanceQueue(activeRosterGroups, lessonsToday)
	const groupStats = calcGroupAttendanceStats(lessons)
	const myCheckInsByLessonId = buildLatestCheckInByLessonId(myCheckIns)

	return (
		<AttendanceHub
			basePath='/support/attendance'
			todayItems={todayItems}
			groups={myGroups}
			groupStats={groupStats}
			myCheckInsByLessonId={myCheckInsByLessonId}
		/>
	)
}
