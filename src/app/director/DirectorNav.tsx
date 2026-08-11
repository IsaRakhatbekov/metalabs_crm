'use client'

import {
	CalendarIcon,
	EmployeesIcon,
	ExpenseIcon,
	FeedbackIcon,
	FolderIcon,
	GridViewIcon,
	OverviewIcon,
	PaymentIcon,
	PersonIcon,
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
		href: '/director',
		label: 'Обзор',
		match: path => path === '/director',
		Icon: OverviewIcon,
	},
	{
		href: '/director/groups',
		label: 'Группы',
		match: path => path.startsWith('/director/groups'),
		Icon: FolderIcon,
	},
	{
		href: '/director/students',
		label: 'Студенты',
		match: path => path.startsWith('/director/students'),
		Icon: PersonIcon,
	},
	{
		href: '/director/employees',
		label: 'Сотрудники',
		match: path => path.startsWith('/director/employees'),
		Icon: EmployeesIcon,
	},
	{
		href: '/director/payments',
		label: 'Оплаты',
		match: path => path.startsWith('/director/payments'),
		Icon: PaymentIcon,
	},
	{
		href: '/director/finance',
		label: 'Финансы',
		match: path => path.startsWith('/director/finance'),
		Icon: ExpenseIcon,
	},
	{
		href: '/director/calendar',
		label: 'Календарь',
		match: path => path.startsWith('/director/calendar'),
		Icon: CalendarIcon,
	},
	{
		href: '/director/planning',
		label: 'Планирование',
		match: path => path.startsWith('/director/planning'),
		Icon: GridViewIcon,
	},
	{
		href: '/director/reports',
		label: 'Отчёты',
		match: path => path.startsWith('/director/reports'),
		Icon: ReportsIcon,
	},
	{
		href: '/director/feedback',
		label: 'Отзывы',
		match: path => path.startsWith('/director/feedback'),
		Icon: FeedbackIcon,
	},
	{
		href: '/director/events',
		label: 'События',
		match: path => path.startsWith('/director/events'),
		Icon: CalendarIcon,
	},
	{
		href: '/director/marketing-reports',
		label: 'Отчёты СММ',
		match: path => path.startsWith('/director/marketing-reports'),
		Icon: ReportsIcon,
	},
	{
		href: '/director/settings',
		label: 'Настройки',
		match: path => path.startsWith('/director/settings'),
		Icon: SettingsIcon,
	},
]

export function DirectorNav() {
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
