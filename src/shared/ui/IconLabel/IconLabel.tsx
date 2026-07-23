import type { ReactNode } from 'react'
import styles from './IconLabel.module.scss'

type IconLabelProps = {
	icon: ReactNode
	children: ReactNode
	className?: string
}

/** Иконка слева от текста. */
export function IconLabel({ icon, children, className }: IconLabelProps) {
	return (
		<span className={[styles.root, className].filter(Boolean).join(' ')}>
			<span className={styles.icon}>{icon}</span>
			<span className={styles.text}>{children}</span>
		</span>
	)
}
