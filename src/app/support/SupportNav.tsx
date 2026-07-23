'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ComponentType } from 'react'
import {
	CalendarIcon,
	FolderIcon,
	OverviewIcon,
	PersonIcon,
	type IconProps,
} from '@/shared/ui/icons'
import styles from './layout.module.scss'

type NavIcon = ComponentType<IconProps>

const NAV_ITEMS: {
	href: string
	label: string
	match: (path: string) => boolean
	Icon?: NavIcon
}[] = [
	{
		href: '/support',
		label: 'Обзор',
		match: path => path === '/support',
		Icon: OverviewIcon,
	},
	{
		href: '/support/groups',
		label: 'Группы',
		match: path => path.startsWith('/support/groups'),
		Icon: FolderIcon,
	},
	{
		href: '/support/students',
		label: 'Студенты',
		match: path => path.startsWith('/support/students'),
		Icon: PersonIcon,
	},
	{
		href: '/support/attendance',
		label: 'Посещаемость',
		match: path => path.startsWith('/support/attendance'),
	},
	{
		href: '/support/calendar',
		label: 'Календарь',
		match: path => path.startsWith('/support/calendar'),
		Icon: CalendarIcon,
	},
	{
		href: '/support/portfolio',
		label: 'Портфолио',
		match: path => path.startsWith('/support/portfolio'),
	},
]

export function SupportNav() {
	const pathname = usePathname()

	return (
		<nav className={styles.nav}>
			{NAV_ITEMS.map(item => {
				const isActive = item.match(pathname)
				const Icon = item.Icon

				return (
					<Link
						key={item.href}
						href={item.href}
						className={[styles.navLink, isActive ? styles.navLinkActive : '']
							.filter(Boolean)
							.join(' ')}
						aria-current={isActive ? 'page' : undefined}
					>
						{Icon ? <Icon size={18} className={styles.navIcon} /> : null}
						{item.label}
					</Link>
				)
			})}
		</nav>
	)
}
