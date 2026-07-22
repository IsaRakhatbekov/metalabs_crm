'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import styles from './layout.module.scss'

const NAV_ITEMS = [
	{ href: '/manager', label: 'Обзор', match: (path: string) => path === '/manager' },
	{
		href: '/manager/groups',
		label: 'Группы',
		match: (path: string) => path.startsWith('/manager/groups'),
	},
	{
		href: '/manager/students',
		label: 'Студенты',
		match: (path: string) => path.startsWith('/manager/students'),
	},
	{
		href: '/manager/employees',
		label: 'Сотрудники',
		match: (path: string) => path.startsWith('/manager/employees'),
	},
	{
		href: '/manager/payments',
		label: 'Оплаты',
		match: (path: string) => path.startsWith('/manager/payments'),
	},
	{
		href: '/manager/calendar',
		label: 'Календарь',
		match: (path: string) => path.startsWith('/manager/calendar'),
	},
] as const

export function ManagerNav() {
	const pathname = usePathname()

	return (
		<nav className={styles.nav}>
			{NAV_ITEMS.map(item => {
				const isActive = item.match(pathname)

				return (
					<Link
						key={item.href}
						href={item.href}
						className={[styles.navLink, isActive ? styles.navLinkActive : '']
							.filter(Boolean)
							.join(' ')}
						aria-current={isActive ? 'page' : undefined}
					>
						{item.label}
					</Link>
				)
			})}
		</nav>
	)
}
