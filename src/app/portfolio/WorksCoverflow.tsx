'use client'

/** 3D coverflow работ студентов: клик по карточке — прокрутка в центр. */

import { useCallback, useEffect, useState, type CSSProperties } from 'react'
import styles from './WorksCoverflow.module.scss'

export type CoverflowSlide = {
	id: string
	title: string
	image: string
	studentName?: string
	courseName?: string
}

type WorksCoverflowProps = {
	slides: CoverflowSlide[]
}

function ArrowIcon({ flipped }: { flipped?: boolean }) {
	return (
		<svg
			width='18'
			height='12'
			viewBox='0 0 18 12'
			fill='none'
			xmlns='http://www.w3.org/2000/svg'
			className={flipped ? styles.arrowFlip : undefined}
			aria-hidden
		>
			<path
				d='M18 5H3.83L7.41 1.41L6 0L0 6L6 12L7.41 10.59L3.83 7H18V5Z'
				fill='currentColor'
			/>
		</svg>
	)
}

export function WorksCoverflow({ slides }: WorksCoverflowProps) {
	const [active, setActive] = useState(() =>
		slides.length > 0 ? Math.floor(slides.length / 2) : 0,
	)

	const goTo = useCallback(
		(index: number) => {
			if (slides.length === 0) return
			const next = ((index % slides.length) + slides.length) % slides.length
			setActive(next)
		},
		[slides.length],
	)

	useEffect(() => {
		const onKey = (event: KeyboardEvent) => {
			if (event.key === 'ArrowLeft') goTo(active - 1)
			if (event.key === 'ArrowRight') goTo(active + 1)
		}
		window.addEventListener('keydown', onKey)
		return () => window.removeEventListener('keydown', onKey)
	}, [active, goTo])

	if (slides.length === 0) {
		return <p className={styles.empty}>Пока нет опубликованных работ</p>
	}

	const current = slides[active]

	return (
		<div className={styles.root}>
			<div className={styles.stage} aria-roledescription='carousel'>
				{slides.map((slide, index) => {
					const offset = index - active
					const abs = Math.abs(offset)
					const isActive = offset === 0

					return (
						<button
							key={slide.id}
							type='button'
							className={[
								styles.card,
								isActive ? styles.cardActive : '',
							]
								.filter(Boolean)
								.join(' ')}
							style={
								{
									'--offset': offset,
									'--abs': abs,
									zIndex: 40 - abs,
								} as CSSProperties
							}
							aria-current={isActive ? 'true' : undefined}
							aria-label={`${slide.title}${slide.studentName ? `, ${slide.studentName}` : ''}`}
							onClick={() => goTo(index)}
						>
							{/* eslint-disable-next-line @next/next/no-img-element */}
							<img
								src={slide.image}
								alt=''
								className={styles.image}
								draggable={false}
							/>
							<span className={styles.cardShade} aria-hidden />
							<span className={styles.cardCaption}>
								<strong>{slide.title}</strong>
								{slide.studentName ? (
									<span>{slide.studentName}</span>
								) : null}
							</span>
						</button>
					)
				})}
			</div>

			{current ? (
				<p className={styles.caption}>
					<span className={styles.captionTitle}>{current.title}</span>
					{current.courseName ? (
						<span className={styles.captionMeta}>{current.courseName}</span>
					) : null}
				</p>
			) : null}

			<div className={styles.controls}>
				<button
					type='button'
					className={styles.navBtn}
					aria-label='Предыдущая работа'
					onClick={() => goTo(active - 1)}
				>
					<ArrowIcon />
				</button>
				<div className={styles.dots} role='tablist' aria-label='Работы'>
					{slides.map((slide, index) => (
						<button
							key={slide.id}
							type='button'
							role='tab'
							aria-selected={index === active}
							className={[
								styles.dot,
								index === active ? styles.dotActive : '',
							]
								.filter(Boolean)
								.join(' ')}
							onClick={() => goTo(index)}
						/>
					))}
				</div>
				<button
					type='button'
					className={styles.navBtn}
					aria-label='Следующая работа'
					onClick={() => goTo(active + 1)}
				>
					<ArrowIcon flipped />
				</button>
			</div>
		</div>
	)
}
