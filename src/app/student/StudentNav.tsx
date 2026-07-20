'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import styles from './layout.module.scss'

const NAV_ITEMS = [
	{ href: '/student', label: 'Обзор', match: (path: string) => path === '/student' },
	{
		href: '/student/lessons',
		label: 'Уроки',
		match: (path: string) => path.startsWith('/student/lessons'),
	},
	{
		href: '/student/calendar',
		label: 'Календарь',
		match: (path: string) => path.startsWith('/student/calendar'),
	},
	{
		href: '/student/portfolio',
		label: 'Портфолио',
		match: (path: string) => path.startsWith('/student/portfolio'),
	},
	{
		href: '/student/payment',
		label: 'Оплата',
		match: (path: string) => path.startsWith('/student/payment'),
	},
] as const

export function StudentNav() {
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
