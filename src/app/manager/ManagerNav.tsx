'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ComponentType } from 'react'
import {
	CalendarIcon,
	DeadlineIcon,
	EmployeesIcon,
	FeedbackIcon,
	FolderIcon,
	OverviewIcon,
	PaymentIcon,
	PersonIcon,
	ReportsIcon,
	SettingsIcon,
	type IconProps,
} from '@/shared/ui/icons'
import styles from './layout.module.scss'

type NavIcon = ComponentType<IconProps>

const NAV_ITEMS: {
	href: string
	label: string
	match: (path: string) => boolean
	Icon: NavIcon
}[] = [
	{
		href: '/manager',
		label: 'Обзор',
		match: path => path === '/manager',
		Icon: OverviewIcon,
	},
	{
		href: '/manager/groups',
		label: 'Группы',
		match: path => path.startsWith('/manager/groups'),
		Icon: FolderIcon,
	},
	{
		href: '/manager/students',
		label: 'Студенты',
		match: path => path.startsWith('/manager/students'),
		Icon: PersonIcon,
	},
	{
		href: '/manager/employees',
		label: 'Сотрудники',
		match: path => path.startsWith('/manager/employees'),
		Icon: EmployeesIcon,
	},
	{
		href: '/manager/payments',
		label: 'Оплаты',
		match: path => path.startsWith('/manager/payments'),
		Icon: PaymentIcon,
	},
	{
		href: '/manager/contracts',
		label: 'Договоры',
		match: path => path.startsWith('/manager/contracts'),
		Icon: ReportsIcon,
	},
	{
		href: '/manager/feedback',
		label: 'Отзывы',
		match: path => path.startsWith('/manager/feedback'),
		Icon: FeedbackIcon,
	},
	{
		href: '/manager/events',
		label: 'События',
		match: path => path.startsWith('/manager/events'),
		Icon: CalendarIcon,
	},
	{
		href: '/manager/marketing-tasks',
		label: 'Задачи СММ',
		match: path => path.startsWith('/manager/marketing-tasks'),
		Icon: DeadlineIcon,
	},
	{
		href: '/manager/calendar',
		label: 'Календарь',
		match: path => path.startsWith('/manager/calendar'),
		Icon: CalendarIcon,
	},
	{
		href: '/manager/settings',
		label: 'Настройки',
		match: path => path.startsWith('/manager/settings'),
		Icon: SettingsIcon,
	},
]

export function ManagerNav() {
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
						<Icon size={18} className={styles.navIcon} />
						{item.label}
					</Link>
				)
			})}
		</nav>
	)
}
