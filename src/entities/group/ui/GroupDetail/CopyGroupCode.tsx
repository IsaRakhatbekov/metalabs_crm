'use client'

import { useState } from 'react'
import styles from './GroupDetail.module.scss'

type CopyGroupCodeProps = {
	code: string
}

export function CopyGroupCode({ code }: CopyGroupCodeProps) {
	const [copied, setCopied] = useState(false)

	const handleCopy = async () => {
		try {
			await navigator.clipboard.writeText(code)
			setCopied(true)
			window.setTimeout(() => setCopied(false), 1600)
		} catch {
			setCopied(false)
		}
	}

	return (
		<button
			type='button'
			className={[styles.codeRow, copied ? styles.codeRowCopied : '']
				.filter(Boolean)
				.join(' ')}
			onClick={handleCopy}
			aria-label={
				copied ? 'Код скопирован' : `Скопировать код группы ${code}`
			}
		>
			<span className={styles.codeContent}>
				<span className={styles.codeLabel}>Код группы</span>
				<span className={styles.codeValue}>{code}</span>
			</span>

			<span className={styles.codeHint} aria-hidden>
				<span className={styles.codeHintLabel}>Скопировать</span>
				<svg
					className={styles.codeIcon}
					viewBox='0 0 24 24'
					fill='none'
					xmlns='http://www.w3.org/2000/svg'
				>
					<path
						d='M10 8V7C10 6.05719 10 5.58579 10.2929 5.29289C10.5858 5 11.0572 5 12 5H17C17.9428 5 18.4142 5 18.7071 5.29289C19 5.58579 19 6.05719 19 7V12C19 12.9428 19 13.4142 18.7071 13.7071C18.4142 14 17.9428 14 17 14H16M7 19H12C12.9428 19 13.4142 19 13.7071 18.7071C14 18.4142 14 17.9428 14 17V12C14 11.0572 14 10.5858 13.7071 10.2929C13.4142 10 12.9428 10 12 10H7C6.05719 10 5.58579 10 5.29289 10.2929C5 10.5858 5 11.0572 5 12V17C5 17.9428 5 18.4142 5.29289 18.7071C5.58579 19 6.05719 19 7 19Z'
						stroke='currentColor'
						strokeLinecap='round'
						strokeLinejoin='round'
					/>
				</svg>
			</span>

			<span className={styles.codeSuccess} aria-hidden>
				<svg
					className={styles.codeCheckIcon}
					viewBox='0 0 24 24'
					fill='none'
					xmlns='http://www.w3.org/2000/svg'
				>
					<path
						d='M4 12.6111L8.92308 17.5L20 6.5'
						stroke='currentColor'
						strokeWidth='2'
						strokeLinecap='round'
						strokeLinejoin='round'
					/>
				</svg>
			</span>
		</button>
	)
}
