'use client'

import { useRouter } from 'next/navigation'
import { useTransition } from 'react'
import {
	approveStaffApplicationAction,
	rejectStaffApplicationAction,
} from '../api/authActions'
import type { StaffApplication } from '@/entities/staff-application'
import { Button } from '@/shared/ui/Button'
import styles from './StaffApplicationsPanel.module.scss'

const ROLE_LABEL = {
	mentor: 'Ментор',
	support: 'Саппорт',
} as const

type StaffApplicationsPanelProps = {
	applications: StaffApplication[]
}

export function StaffApplicationsPanel({
	applications,
}: StaffApplicationsPanelProps) {
	const router = useRouter()
	const [isPending, startTransition] = useTransition()

	if (applications.length === 0) {
		return <p className={styles.empty}>Новых заявок нет</p>
	}

	const review = (id: string, action: 'approve' | 'reject') => {
		startTransition(async () => {
			const result =
				action === 'approve'
					? await approveStaffApplicationAction(id)
					: await rejectStaffApplicationAction(id)

			if (result.ok) {
				router.refresh()
			}
		})
	}

	return (
		<ul className={styles.list}>
			{applications.map(item => (
				<li key={item.id} className={styles.card}>
					<div className={styles.main}>
						<p className={styles.name}>{item.fullName}</p>
						<p className={styles.meta}>
							{ROLE_LABEL[item.role]} · @{item.login} · {item.phone}
						</p>
					</div>
					<div className={styles.actions}>
						<Button
							disabled={isPending}
							onClick={() => review(item.id, 'approve')}
						>
							Одобрить
						</Button>
						<Button
							variant='secondary'
							disabled={isPending}
							onClick={() => review(item.id, 'reject')}
						>
							Отклонить
						</Button>
					</div>
				</li>
			))}
		</ul>
	)
}
