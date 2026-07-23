import { LogoutButton } from '@/features/auth'
import { BrandLogo } from '@/shared/ui/BrandLogo'
import { MentorNav } from './MentorNav'
import styles from './layout.module.scss'

export default function MentorLayout({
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
				<MentorNav />
				<div className={styles.asideFooter}>
					<LogoutButton />
				</div>
			</aside>
			<main className={styles.main}>{children}</main>
		</div>
	)
}
