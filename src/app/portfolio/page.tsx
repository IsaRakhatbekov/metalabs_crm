/** Публичная витрина: работы студентов на кольцах-орбитах вокруг лого. */

import type { Metadata } from 'next'
import { getGroups } from '@/entities/group'
import { getPortfolios } from '@/entities/portfolio'
import { getStudents } from '@/entities/student'
import {
	PortfolioConstellation,
	type ConstellationRing,
} from './PortfolioConstellation'
import styles from './page.module.scss'

export const metadata: Metadata = {
	title: 'MetaLabs - школа программирования',
	description:
		'Работы студентов MetaLabs — курсы и результаты обучения.',
}

export default async function PortfolioShowcasePage() {
	const [groups, students, portfolios] = await Promise.all([
		getGroups(),
		getStudents(),
		getPortfolios({ status: 'published' }),
	])

	const groupsById = new Map(groups.map(group => [group.id, group]))
	const studentsById = new Map(students.map(student => [student.id, student]))

	const byGroup = new Map<string, typeof portfolios>()
	for (const item of portfolios) {
		const list = byGroup.get(item.groupId)
		if (list) list.push(item)
		else byGroup.set(item.groupId, [item])
	}

	const rings: ConstellationRing[] = Array.from(byGroup.entries())
		.map(([groupId, items]) => ({
			groupId,
			groupName: groupsById.get(groupId)?.name ?? 'Курс',
			items: items.map(item => ({
				id: item.id,
				title: item.title,
				description: item.description,
				screenshots: item.screenshots.filter(Boolean),
				links: item.links,
				studentName: studentsById.get(item.studentId)?.fullName ?? 'Студент',
			})),
		}))
		.sort((a, b) => a.items.length - b.items.length)

	return (
		<div className={styles.page}>
			<PortfolioConstellation rings={rings} />
		</div>
	)
}
