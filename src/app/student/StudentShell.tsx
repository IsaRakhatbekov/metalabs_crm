'use client'

import { LogoutButton } from '@/features/auth/ui/LogoutButton'
import { BrandLogo } from '@/shared/ui/BrandLogo'
import { ThemeToggle } from '@/shared/ui/ThemeToggle'
import { usePathname } from 'next/navigation'
import { StudentNav } from './StudentNav'
import styles from './layout.module.scss'

/** Полноэкранные страницы без бокового меню, например CodePen-редактор ДЗ. */
const FULLSCREEN_PATH = /^\/student\/lessons\/[^/]+$/

export function StudentShell({ children }: { children: React.ReactNode }) {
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
					<ThemeToggle />
					<LogoutButton />
				</div>
			</aside>
			<main className={styles.main}>{children}</main>
		</div>
	)
}
