'use client'

/**
 * LogoutButton импортируется напрямую из ui/LogoutButton, а не из барреля
 * @/features/auth: StudentShell — 'use client' (нужен usePathname), а баррель
 * реэкспортирует getCurrentUser/authActions, которые тянут next/headers —
 * серверный API, недопустимый в клиентском бандле.
 */
import { LogoutButton } from '@/features/auth/ui/LogoutButton'
import type { UserRole } from '@/entities/user/model/types'
import { BrandLogo } from '@/shared/ui/BrandLogo'
import { PortfolioLink } from '@/shared/ui/PortfolioLink'
import { RoleSwitcher } from '@/shared/ui/RoleSwitcher'
import { ThemeToggle } from '@/shared/ui/ThemeToggle'
import { usePathname } from 'next/navigation'
import { StudentNav } from './StudentNav'
import styles from './layout.module.scss'

/** Полноэкранные страницы без бокового меню, например CodePen-редактор ДЗ. */
const FULLSCREEN_PATH = /^\/student\/lessons\/[^/]+$/

type StudentShellProps = {
	children: React.ReactNode
	roles: UserRole[]
	activeRole: UserRole
}

export function StudentShell({ children, roles, activeRole }: StudentShellProps) {
	const pathname = usePathname()
	const isFullscreen = FULLSCREEN_PATH.test(pathname ?? '')

	if (isFullscreen) {
		return <main className={styles.main}>{children}</main>
	}

	return (
		<div className={styles.shell}>
			<aside className={styles.aside}>
				<div className={styles.brand}>
					<BrandLogo size={32} />
					<span className={styles.brandText}>MetaLabs</span>
				</div>
				<StudentNav />
				<div className={styles.asideFooter}>
					<RoleSwitcher roles={roles} activeRole={activeRole} />
					<PortfolioLink />
					<ThemeToggle />
					<LogoutButton />
				</div>
			</aside>
			<main className={styles.main}>{children}</main>
		</div>
	)
}
