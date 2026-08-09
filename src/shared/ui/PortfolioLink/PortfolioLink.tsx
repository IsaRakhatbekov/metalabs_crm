import { PortfolioIcon } from '@/shared/ui/icons'
import styles from './PortfolioLink.module.scss'

/** Ссылка на публичную витрину /portfolio — в подвале сайдбара, рядом со сменой темы. */
export function PortfolioLink() {
	return (
		<a
			href='/portfolio'
			target='_blank'
			rel='noopener noreferrer'
			className={styles.link}
		>
			<PortfolioIcon size={16} className={styles.icon} />
			Витрина
		</a>
	)
}
