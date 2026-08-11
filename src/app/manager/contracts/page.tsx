/** Все договоры студентов — черновики и отправленные, менеджер открывает и печатает. */

import { notFound } from 'next/navigation'
import Link from 'next/link'
import { getContracts } from '@/entities/contract'
import { getCurrentUser } from '@/features/auth'
import styles from './page.module.scss'

const STATUS_LABEL = {
	draft: 'Черновик',
	submitted: 'Отправлен',
} as const

function formatRuDate(value: string | null): string {
	if (!value) return '—'
	const date = new Date(value)
	if (Number.isNaN(date.getTime())) return '—'
	return date.toLocaleDateString('ru-RU')
}

export default async function ManagerContractsPage() {
	const user = await getCurrentUser()

	if (!user || (user.role !== 'director' && user.role !== 'manager')) {
		notFound()
	}

	const contracts = await getContracts()
	const sorted = [...contracts].sort((a, b) =>
		b.updatedAt.localeCompare(a.updatedAt),
	)

	return (
		<section className={styles.page}>
			<header className={styles.header}>
				<h1 className={styles.title}>Договоры</h1>
				<p className={styles.hint}>
					Документы студентов: фото паспорта → данные распознаны ИИ → готовый
					договор для печати.
				</p>
			</header>

			{sorted.length === 0 ? (
				<p className={styles.empty}>Договоров пока нет</p>
			) : (
				<div className={styles.tableFrame}>
					<table className={styles.table}>
						<thead>
							<tr>
								<th scope='col'>Студент</th>
								<th scope='col'>Курс</th>
								<th scope='col'>№ договора</th>
								<th scope='col'>Статус</th>
								<th scope='col'>Обновлён</th>
								<th scope='col'>
									<span className={styles.srOnly}>Действие</span>
								</th>
							</tr>
						</thead>
						<tbody>
							{sorted.map(contract => (
								<tr key={contract.id}>
									<td>{contract.fullName || '—'}</td>
									<td>{contract.courseName || '—'}</td>
									<td>№ {contract.contractNumber}</td>
									<td>
										<span
											className={[
												styles.badge,
												contract.status === 'submitted' ? styles.badgeSubmitted : '',
											]
												.filter(Boolean)
												.join(' ')}
										>
											{STATUS_LABEL[contract.status]}
										</span>
									</td>
									<td>{formatRuDate(contract.updatedAt)}</td>
									<td className={styles.actionCell}>
										<Link href={`/manager/contracts/${contract.id}`} className={styles.link}>
											Открыть
										</Link>
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			)}
		</section>
	)
}
