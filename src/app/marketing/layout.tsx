import { getCurrentUser, LogoutButton } from '@/features/auth'
import { BrandLogo } from '@/shared/ui/BrandLogo'
import { PortfolioLink } from '@/shared/ui/PortfolioLink'
import { RoleSwitcher } from '@/shared/ui/RoleSwitcher'
import { ThemeToggle } from '@/shared/ui/ThemeToggle'
import { MarketingNav } from './MarketingNav'
import styles from './layout.module.scss'

export default async function MarketingLayout({
	children,
}: {
	children: React.ReactNode
}) {
	const user = await getCurrentUser()

	return (
		<div className={styles.shell}>
			<aside className={styles.aside}>
				<div className={styles.brand}>
					<BrandLogo size={32} />
					<span className={styles.brandText}>MetaLabs</span>
				</div>
				<MarketingNav />
				<div className={styles.asideFooter}>
					{user ? (
						<RoleSwitcher roles={user.roles} activeRole={user.role} />
					) : null}
					<PortfolioLink />
					<ThemeToggle />
					<LogoutButton />
				</div>
			</aside>
			<main className={styles.main}>{children}</main>
		</div>
	)
}
