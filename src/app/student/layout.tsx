import { LogoutButton } from '@/features/auth'
import { BrandLogo } from '@/shared/ui/BrandLogo'
import { StudentNav } from './StudentNav'
import styles from './layout.module.scss'

export default function StudentLayout({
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
				<StudentNav />
				<div className={styles.asideFooter}>
					<LogoutButton />
				</div>
			</aside>
			<main className={styles.main}>{children}</main>
		</div>
	)
}
