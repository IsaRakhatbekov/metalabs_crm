import { LogoutButton } from '@/features/auth'
import { BrandLogo } from '@/shared/ui/BrandLogo'
import { PortfolioLink } from '@/shared/ui/PortfolioLink'
import { ThemeToggle } from '@/shared/ui/ThemeToggle'
import { ManagerNav } from './ManagerNav'
import styles from './layout.module.scss'

export default function ManagerLayout({
	children,
}: {
	children: React.ReactNode
}) {
	return (
		<div className={styles.shell}>
			<aside className={styles.aside}>
				<div className={styles.brand}>
					<BrandLogo size={32} />
					<span className={styles.brandText}>MetaLabs</span>
				</div>
				<ManagerNav />
				<div className={styles.asideFooter}>
					<PortfolioLink />
					<ThemeToggle />
					<LogoutButton />
				</div>
			</aside>
			<main className={styles.main}>{children}</main>
		</div>
	)
}
