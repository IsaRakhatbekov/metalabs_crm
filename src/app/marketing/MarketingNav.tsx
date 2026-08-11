'use client'

import { OverviewIcon, ReportsIcon, type IconProps } from '@/shared/ui/icons'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ComponentType } from 'react'
import styles from './layout.module.scss'

type NavIcon = ComponentType<IconProps>

const NAV_ITEMS: {
	href: string
	label: string
	match: (path: string) => boolean
	Icon: NavIcon
}[] = [
	{
		href: '/marketing',
		label: 'Обзор',
		match: path => path === '/marketing',
		Icon: OverviewIcon,
	},
	{
		href: '/marketing/reports',
		label: 'Отчёты',
		match: path => path.startsWith('/marketing/reports'),
		Icon: ReportsIcon,
	},
]

export function MarketingNav() {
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
