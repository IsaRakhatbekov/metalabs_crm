'use client'

import { useEffect } from 'react'
import styles from './Modal.module.scss'

type ModalProps = {
	open: boolean
	onClose: () => void
	title: string
	children: React.ReactNode
	/** Широкая модалка — для скриншотов и галерей */
	size?: 'md' | 'lg'
}

export function Modal({
	open,
	onClose,
	title,
	children,
	size = 'md',
}: ModalProps) {
	useEffect(() => {
		if (!open) return

		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key === 'Escape') onClose()
		}

		document.addEventListener('keydown', onKeyDown)
		const previousOverflow = document.body.style.overflow
		document.body.style.overflow = 'hidden'

		return () => {
			document.removeEventListener('keydown', onKeyDown)
			document.body.style.overflow = previousOverflow
		}
	}, [open, onClose])

	if (!open) return null

	return (
		<div className={styles.root} role='presentation'>
			<button
				type='button'
				className={styles.backdrop}
				aria-label='Закрыть'
				onClick={onClose}
			/>
			<div
				className={[styles.dialog, size === 'lg' ? styles.dialogLg : '']
					.filter(Boolean)
					.join(' ')}
				role='dialog'
				aria-modal='true'
				aria-labelledby='modal-title'
			>
				{title ? (
					<h2 id='modal-title' className={styles.title}>
						{title}
					</h2>
				) : null}
				<div className={styles.body}>{children}</div>
			</div>
		</div>
	)
}
