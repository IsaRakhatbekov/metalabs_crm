import Image from 'next/image'
import styles from './BrandLogo.module.scss'

type BrandLogoProps = {
	/** mark — только скобки; full — лого с текстом */
	variant?: 'mark' | 'full'
	/** Для сайдбара рядом с текстом */
	size?: number
	className?: string
	priority?: boolean
}

export function BrandLogo({
	variant = 'mark',
	size = 28,
	className,
	priority = false,
}: BrandLogoProps) {
	if (variant === 'full') {
		return (
			<Image
				src='/brand/logo.png'
				alt='MetaLabs'
				width={180}
				height={180}
				className={[styles.full, className].filter(Boolean).join(' ')}
				priority={priority}
			/>
		)
	}

	return (
		<Image
			src='/brand/mark.png'
			alt=''
			width={size}
			height={size}
			className={[styles.mark, className].filter(Boolean).join(' ')}
			priority={priority}
			aria-hidden
		/>
	)
}
