import { LogoutButton } from '@/features/auth'
import { BrandLogo } from '@/shared/ui/BrandLogo'
import { DirectorNav } from './DirectorNav'
import styles from './layout.module.scss'

export default function DirectorLayout({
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
				<DirectorNav />
				<div className={styles.asideFooter}>
					<LogoutButton />
				</div>
			</aside>
			<main className={styles.main}>{children}</main>
		</div>
	)
}
