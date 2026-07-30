'use client'

import {
	AttendanceIcon,
	CalendarIcon,
	FolderIcon,
	OverviewIcon,
	PersonIcon,
	PortfolioIcon,
	type IconProps,
} from '@/shared/ui/icons'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ComponentType } from 'react'
import styles from './layout.module.scss'

type NavIcon = ComponentType<IconProps>

const NAV_ITEMS: {
	href: string
	label: string
	match: (path: string) => boolean
	Icon?: NavIcon
}[] = [
	{
		href: '/mentor',
		label: 'Обзор',
		match: path => path === '/mentor',
		Icon: OverviewIcon,
	},
	{
		href: '/mentor/groups',
		label: 'Группы',
		match: path => path.startsWith('/mentor/groups'),
		Icon: FolderIcon,
	},
	{
		href: '/mentor/students',
		label: 'Студенты',
		match: path => path.startsWith('/mentor/students'),
		Icon: PersonIcon,
	},
	{
		href: '/mentor/attendance',
		label: 'Посещаемость',
		match: path => path.startsWith('/mentor/attendance'),
		Icon: AttendanceIcon,
	},
	{
		href: '/mentor/calendar',
		label: 'Календарь',
		match: path => path.startsWith('/mentor/calendar'),
		Icon: CalendarIcon,
	},
	{
		href: '/mentor/portfolio',
		label: 'Портфолио',
		match: path => path.startsWith('/mentor/portfolio'),
		Icon: PortfolioIcon,
	},
]

export function MentorNav() {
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
