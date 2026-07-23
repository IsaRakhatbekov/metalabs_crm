import { LoginForm } from '@/features/auth'
import { PlexusBackground } from '@/shared/ui/PlexusBackground'
import styles from './auth.module.scss'

export default function LoginPage() {
	return (
		<div className={styles.page}>
			<PlexusBackground />
			<div className={styles.content}>
				<div className={styles.brand}>MetaLabs</div>
				<LoginForm />
			</div>
		</div>
	)
}
