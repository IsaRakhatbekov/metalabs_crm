/** Менеджер ставит задачи СММ-специалисту. */

import { notFound } from 'next/navigation'
import { getMarketingTasks, CreateMarketingTaskButton, MarketingTasksList } from '@/entities/marketing-task'
import { getCurrentUser } from '@/features/auth'
import styles from './page.module.scss'

export default async function ManagerMarketingTasksPage() {
	const user = await getCurrentUser()

	if (!user || (user.role !== 'director' && user.role !== 'manager')) {
		notFound()
	}

	const tasks = await getMarketingTasks()

	return (
		<section className={styles.page}>
			<header className={styles.header}>
				<div>
					<h1 className={styles.title}>Задачи СММ</h1>
					<p className={styles.hint}>
						Поставить задачу СММ-специалисту — например, обновить актуальное в
						Instagram.
					</p>
				</div>
				<CreateMarketingTaskButton />
			</header>

			<MarketingTasksList tasks={tasks} />
		</section>
	)
}
