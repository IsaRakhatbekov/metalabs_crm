'use client'

/** Переключатель активной роли — виден только если у пользователя больше одной роли. */

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { switchActiveRoleAction } from '@/entities/user/api/switchActiveRoleAction'
import type { UserRole } from '@/entities/user/model/types'
import { PersonIcon } from '@/shared/ui/icons'
import styles from './RoleSwitcher.module.scss'

const ROLE_LABELS: Record<UserRole, string> = {
	director: 'Директор',
	manager: 'Менеджер',
	mentor: 'Ментор',
	support: 'Саппорт',
	student: 'Студент',
	marketing: 'СММ',
}

type RoleSwitcherProps = {
	roles: UserRole[]
	activeRole: UserRole
}

export function RoleSwitcher({ roles, activeRole }: RoleSwitcherProps) {
	const router = useRouter()
	const [isOpen, setIsOpen] = useState(false)
	const [isPending, startTransition] = useTransition()
	const [error, setError] = useState<string | null>(null)

	if (roles.length <= 1) return null

	const otherRoles = roles.filter(role => role !== activeRole)

	const handleSwitch = (nextRole: UserRole) => {
		setError(null)
		startTransition(async () => {
			const result = await switchActiveRoleAction(nextRole)
			if (!result.ok) {
				setError(result.error)
				return
			}
			setIsOpen(false)
			router.push(result.redirectTo)
		})
	}

	return (
		<div className={styles.root}>
			<button
				type='button'
				className={styles.toggle}
				onClick={() => setIsOpen(current => !current)}
				disabled={isPending}
			>
				<PersonIcon size={16} className={styles.icon} />
				{isPending ? 'Переключение…' : ROLE_LABELS[activeRole]}
			</button>

			{isOpen ? (
				<div className={styles.list}>
					{otherRoles.map(role => (
						<button
							key={role}
							type='button'
							className={styles.option}
							onClick={() => handleSwitch(role)}
							disabled={isPending}
						>
							{ROLE_LABELS[role]}
						</button>
					))}
				</div>
			) : null}

			{error ? <p className={styles.error}>{error}</p> : null}
		</div>
	)
}
