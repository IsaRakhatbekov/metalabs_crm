'use client'

/** Бесконечная лента партнёров с fade по краям. */

import styles from './PartnersMarquee.module.scss'

const PARTNERS = [
	{ name: 'Nvidia', src: 'https://storage.efferd.com/logo/nvidia-wordmark.svg' },
	{ name: 'Supabase', src: 'https://storage.efferd.com/logo/supabase-wordmark.svg' },
	{ name: 'OpenAI', src: 'https://storage.efferd.com/logo/openai-wordmark.svg' },
	{ name: 'Turso', src: 'https://storage.efferd.com/logo/turso-wordmark.svg' },
	{ name: 'Vercel', src: 'https://storage.efferd.com/logo/vercel-wordmark.svg' },
	{ name: 'GitHub', src: 'https://storage.efferd.com/logo/github-wordmark.svg' },
	{ name: 'Claude', src: 'https://storage.efferd.com/logo/claude-wordmark.svg' },
	{ name: 'Clerk', src: 'https://storage.efferd.com/logo/clerk-wordmark.svg' },
]

export function PartnersMarquee() {
	const track = [...PARTNERS, ...PARTNERS]

	return (
		<div className={styles.root} aria-label='Партнёры'>
			<div className={styles.fadeLeft} aria-hidden />
			<div className={styles.fadeRight} aria-hidden />
			<div className={styles.viewport}>
				<ul className={styles.track}>
					{track.map((partner, index) => (
						<li
							key={`${partner.name}-${index}`}
							className={styles.item}
							aria-hidden={index >= PARTNERS.length}
						>
							{/* eslint-disable-next-line @next/next/no-img-element */}
							<img
								src={partner.src}
								alt={index < PARTNERS.length ? partner.name : ''}
								className={styles.logo}
								loading='lazy'
								draggable={false}
							/>
						</li>
					))}
				</ul>
			</div>
		</div>
	)
}
