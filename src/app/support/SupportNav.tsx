'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import styles from './layout.module.scss'

const NAV_ITEMS = [
	{ href: '/support', label: 'Обзор', match: (path: string) => path === '/support' },
	{
		href: '/support/groups',
		label: 'Группы',
		match: (path: string) => path.startsWith('/support/groups'),
	},
	{
		href: '/support/students',
		label: 'Студенты',
		match: (path: string) => path.startsWith('/support/students'),
	},
	{
		href: '/support/attendance',
		label: 'Посещаемость',
		match: (path: string) => path.startsWith('/support/attendance'),
	},
	{
		href: '/support/calendar',
		label: 'Календарь',
		match: (path: string) => path.startsWith('/support/calendar'),
	},
	{
		href: '/support/portfolio',
		label: 'Портфолио',
		match: (path: string) => path.startsWith('/support/portfolio'),
	},
] as const

export function SupportNav() {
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
