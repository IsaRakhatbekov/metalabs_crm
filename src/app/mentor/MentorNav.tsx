'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import styles from './layout.module.scss'

const NAV_ITEMS = [
	{ href: '/mentor', label: 'Обзор', match: (path: string) => path === '/mentor' },
	{
		href: '/mentor/groups',
		label: 'Группы',
		match: (path: string) => path.startsWith('/mentor/groups'),
	},
	{
		href: '/mentor/students',
		label: 'Студенты',
		match: (path: string) => path.startsWith('/mentor/students'),
	},
	{
		href: '/mentor/attendance',
		label: 'Посещаемость',
		match: (path: string) => path.startsWith('/mentor/attendance'),
	},
	{
		href: '/mentor/calendar',
		label: 'Календарь',
		match: (path: string) => path.startsWith('/mentor/calendar'),
	},
	{
		href: '/mentor/portfolio',
		label: 'Портфолио',
		match: (path: string) => path.startsWith('/mentor/portfolio'),
	},
] as const

export function MentorNav() {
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
