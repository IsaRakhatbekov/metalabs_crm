'use client'

/** Карточка проекта: превью, галерея в модалке, текстовые ссылки. */

import { useState } from 'react'
import { Modal } from '@/shared/ui/Modal'
import type { PortfolioFull, PortfolioStatus } from '../model/types'
import styles from './PortfolioCard.module.scss'

const STATUS_LABEL: Record<PortfolioStatus, string> = {
	draft: 'Черновик',
	pending: 'На модерации',
	published: 'Опубликовано',
	rejected: 'Отклонено',
}

type PortfolioCardProps = {
	portfolio: PortfolioFull
	/** Имя студента — подмешивается сверху из entities/student */
	studentName?: string
	/** Название курса/группы — подмешивается сверху из entities/group */
	courseName?: string
	/** Статус модерации; для гостя обычно false */
	showStatus?: boolean
}

export function PortfolioCard({
	portfolio,
	studentName,
	courseName,
	showStatus = false,
}: PortfolioCardProps) {
	const screenshots = portfolio.screenshots.filter(Boolean)
	const cover = screenshots[0] ?? ''
	const [isOpen, setIsOpen] = useState(false)
	const [activeIndex, setActiveIndex] = useState(0)

	const openGallery = () => {
		if (screenshots.length === 0) return
		setActiveIndex(0)
		setIsOpen(true)
	}

	const linkRows = [
		portfolio.links.project
			? { label: 'Ссылка на проект', href: portfolio.links.project }
			: null,
		portfolio.links.github
			? { label: 'Ссылка на GitHub', href: portfolio.links.github }
			: null,
		portfolio.links.linkedin
			? { label: 'Ссылка на LinkedIn', href: portfolio.links.linkedin }
			: null,
	].filter(Boolean) as { label: string; href: string }[]

	return (
		<>
			<article className={styles.card}>
				<button
					type='button'
					className={styles.media}
					onClick={openGallery}
					aria-label='Открыть скриншоты'
					disabled={screenshots.length === 0}
				>
					{cover ? (
						// eslint-disable-next-line @next/next/no-img-element
						<img
							className={styles.screenshot}
							src={cover}
							alt={portfolio.title}
						/>
					) : null}

					{showStatus ? (
						<span
							className={[
								styles.status,
								styles[`status_${portfolio.status}`],
							].join(' ')}
						>
							{STATUS_LABEL[portfolio.status]}
						</span>
					) : null}

					{screenshots.length > 1 ? (
						<span className={styles.countBadge}>
							{screenshots.length} фото
						</span>
					) : null}
				</button>

				<div className={styles.body}>
					<h2 className={styles.title}>{portfolio.title}</h2>

					{(studentName || courseName) && (
						<p className={styles.meta}>
							{[studentName, courseName].filter(Boolean).join(' · ')}
						</p>
					)}

					<p className={styles.description}>{portfolio.description}</p>

					{portfolio.status === 'rejected' &&
					showStatus &&
					portfolio.rejectReason ? (
						<p className={styles.rejectReason}>{portfolio.rejectReason}</p>
					) : null}

					{linkRows.length > 0 ? (
						<div className={styles.links}>
							{linkRows.map(link => (
								<p key={link.label} className={styles.linkRow}>
									<span className={styles.linkLabel}>{link.label}: </span>
									<a
										className={styles.link}
										href={link.href}
										target='_blank'
										rel='noopener noreferrer'
									>
										{link.href}
									</a>
								</p>
							))}
						</div>
					) : null}
				</div>
			</article>

			<Modal
				open={isOpen}
				onClose={() => setIsOpen(false)}
				title={portfolio.title}
				size='lg'
			>
				<div className={styles.gallery}>
					{screenshots[activeIndex] ? (
						// eslint-disable-next-line @next/next/no-img-element
						<img
							className={styles.galleryImage}
							src={screenshots[activeIndex]}
							alt={`${portfolio.title} — фото ${activeIndex + 1}`}
						/>
					) : null}

					{screenshots.length > 1 ? (
						<div className={styles.galleryNav}>
							<button
								type='button'
								className={styles.galleryButton}
								onClick={() =>
									setActiveIndex(index =>
										index === 0 ? screenshots.length - 1 : index - 1,
									)
								}
							>
								Назад
							</button>
							<p className={styles.galleryCounter}>
								{activeIndex + 1} / {screenshots.length}
							</p>
							<button
								type='button'
								className={styles.galleryButton}
								onClick={() =>
									setActiveIndex(index =>
										index === screenshots.length - 1 ? 0 : index + 1,
									)
								}
							>
								Дальше
							</button>
						</div>
					) : null}
				</div>
			</Modal>
		</>
	)
}
