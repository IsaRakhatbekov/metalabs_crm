/**
 * Отчёт «Посещаемость сотрудников» — история фото-отметок ментора/саппорта +
 * кто сейчас не отметился (40+ минут от начала урока). Детект «не пришёл» —
 * best-effort пересчёт при каждом заходе на страницу (без реального крона на
 * бэкенде мгновенный пуш ровно на 40-й минуте не сделать — см. коммент в
 * missingCheckInNotifyTracker.ts).
 */

import {
	detectMissingCheckIns,
	getEmployeeCheckIns,
	markMissingCheckInNotified,
	missingCheckInKey,
	wasMissingCheckInNotified,
	EmployeeAttendanceReport,
	type RequiredCheckIn,
} from '@/entities/employee-checkin'
import { getGroups } from '@/entities/group'
import { getLessons } from '@/entities/lesson'
import { notifyDirector } from '@/shared/lib/telegram/notifyDirector'
import { BackLink } from '@/shared/ui/BackLink'
import styles from '../page.module.scss'

function todayValue(): string {
	const now = new Date()
	const y = now.getFullYear()
	const m = String(now.getMonth() + 1).padStart(2, '0')
	const d = String(now.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

export default async function DirectorEmployeeAttendanceReportPage() {
	const today = todayValue()

	const [groups, lessons, checkIns] = await Promise.all([
		getGroups(),
		getLessons(),
		getEmployeeCheckIns(),
	])

	const groupById = new Map(groups.map(group => [group.id, group]))
	const lessonsToday = lessons.filter(lesson => lesson.date === today)

	const required: RequiredCheckIn[] = []
	for (const lesson of lessonsToday) {
		const group = groupById.get(lesson.groupId)
		if (!group) continue

		if (group.mentor.id !== 'unassigned') {
			required.push({
				employeeId: group.mentor.id,
				employeeName: group.mentor.name,
				groupId: group.id,
				groupName: group.name,
				lessonId: lesson.id,
				date: lesson.date,
				scheduledTime: lesson.timeStart,
			})
		}
		if (group.support.id !== 'unassigned') {
			required.push({
				employeeId: group.support.id,
				employeeName: group.support.name,
				groupId: group.id,
				groupName: group.name,
				lessonId: lesson.id,
				date: lesson.date,
				scheduledTime: lesson.timeStart,
			})
		}
	}

	const missing = detectMissingCheckIns(required, checkIns, new Date())

	for (const item of missing) {
		const key = missingCheckInKey(item.employeeId, item.lessonId, item.date)
		if (wasMissingCheckInNotified(key)) continue

		await notifyDirector(
			`🚫 ${item.employeeName} не отметился на уроке «${item.groupName}» (начало в ${item.scheduledTime}) — уже ${item.minutesOverdue} мин. без отметки`,
		)
		markMissingCheckInNotified(key)
	}

	return (
		<section className={styles.page}>
			<header className={styles.header}>
				<div className={styles.headerMain}>
					<BackLink href='/director/reports'>К отчётам</BackLink>
					<h1 className={styles.title}>Посещаемость сотрудников</h1>
				</div>
			</header>

			<EmployeeAttendanceReport checkIns={checkIns} missing={missing} />
		</section>
	)
}
