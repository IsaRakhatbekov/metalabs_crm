'use client'

import { useRouter } from 'next/navigation'
import { useTransition } from 'react'
import { LogoutIcon } from '@/shared/ui/icons'
import { logoutAction } from '../api/authActions'
import styles from './LogoutButton.module.scss'

export function LogoutButton() {
	const router = useRouter()
	const [isPending, startTransition] = useTransition()

	return (
		<button
			type='button'
			className={styles.button}
			disabled={isPending}
			onClick={() => {
				startTransition(async () => {
					await logoutAction()
					router.replace('/login')
					router.refresh()
				})
			}}
		>
			<LogoutIcon size={16} className={styles.icon} />
			{isPending ? 'Выход…' : 'Выйти'}
		</button>
	)
}
