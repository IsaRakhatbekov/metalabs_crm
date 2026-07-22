'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import styles from './layout.module.scss'

const NAV_ITEMS = [
	{ href: '/director', label: 'Обзор', match: (path: string) => path === '/director' },
	{
		href: '/director/groups',
		label: 'Группы',
		match: (path: string) => path.startsWith('/director/groups'),
	},
	{
		href: '/director/students',
		label: 'Студенты',
		match: (path: string) => path.startsWith('/director/students'),
	},
	{
		href: '/director/employees',
		label: 'Сотрудники',
		match: (path: string) => path.startsWith('/director/employees'),
	},
	{
		href: '/director/payments',
		label: 'Оплаты',
		match: (path: string) => path.startsWith('/director/payments'),
	},
	{
		href: '/director/calendar',
		label: 'Календарь',
		match: (path: string) => path.startsWith('/director/calendar'),
	},
	{
		href: '/director/reports',
		label: 'Отчёты',
		match: (path: string) => path.startsWith('/director/reports'),
	},
	{
		href: '/director/settings',
		label: 'Настройки',
		match: (path: string) => path.startsWith('/director/settings'),
	},
] as const

export function DirectorNav() {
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
