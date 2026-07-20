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
					<span className={styles.brandMark} aria-hidden />
					<span className={styles.brandText}>MetaLabs</span>
				</div>
				<StudentNav />
			</aside>
			<main className={styles.main}>{children}</main>
		</div>
	)
}
