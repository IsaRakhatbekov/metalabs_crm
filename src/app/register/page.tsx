import { RegisterForm } from '@/features/auth'
import { PlexusBackground } from '@/shared/ui/PlexusBackground'
import styles from '../login/auth.module.scss'

export default function RegisterPage() {
	return (
		<div className={styles.page}>
			<PlexusBackground />
			<div className={styles.content}>
				<div className={styles.brand}>MetaLabs</div>
				<RegisterForm />
			</div>
		</div>
	)
}
