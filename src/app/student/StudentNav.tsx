'use client'

import {
	CalendarIcon,
	FeedbackIcon,
	FolderIcon,
	LessonIcon,
	OverviewIcon,
	PaymentIcon,
	PortfolioIcon,
	ReportsIcon,
	SettingsIcon,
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
		href: '/student',
		label: 'Обзор',
		match: path => path === '/student',
		Icon: OverviewIcon,
	},
	{
		href: '/student/lessons',
		label: 'Уроки',
		match: path => path.startsWith('/student/lessons'),
		Icon: LessonIcon,
	},
	{
		href: '/student/calendar',
		label: 'Календарь',
		match: path => path.startsWith('/student/calendar'),
		Icon: CalendarIcon,
	},
	{
		href: '/student/portfolio',
		label: 'Портфолио',
		match: path => path.startsWith('/student/portfolio'),
		Icon: PortfolioIcon,
	},
	{
		href: '/student/rating',
		label: 'Рейтинг',
		match: path => path.startsWith('/student/rating'),
		Icon: ReportsIcon,
	},
	{
		href: '/student/payment',
		label: 'Оплата',
		match: path => path.startsWith('/student/payment'),
		Icon: PaymentIcon,
	},
	{
		href: '/student/contract',
		label: 'Договор',
		match: path => path.startsWith('/student/contract'),
		Icon: FolderIcon,
	},
	{
		href: '/student/feedback',
		label: 'Отзывы',
		match: path => path.startsWith('/student/feedback'),
		Icon: FeedbackIcon,
	},
	{
		href: '/student/settings',
		label: 'Настройки',
		match: path => path.startsWith('/student/settings'),
		Icon: SettingsIcon,
	},
]

export function StudentNav() {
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
