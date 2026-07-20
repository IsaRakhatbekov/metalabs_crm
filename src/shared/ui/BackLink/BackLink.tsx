import Link from 'next/link'
import styles from './BackLink.module.scss'

type BackLinkProps = {
	href: string
	children?: React.ReactNode
}

export function BackLink({ href, children = 'Назад' }: BackLinkProps) {
	return (
		<Link href={href} className={styles.link}>
			<svg
				className={styles.icon}
				viewBox='0 0 24 24'
				fill='none'
				xmlns='http://www.w3.org/2000/svg'
				aria-hidden='true'
			>
				<path
					d='M6 12H18M6 12L11 7M6 12L11 17'
					stroke='currentColor'
					strokeWidth='1.75'
					strokeLinecap='round'
					strokeLinejoin='round'
				/>
			</svg>{' '}
			{children}
		</Link>
	)
}
