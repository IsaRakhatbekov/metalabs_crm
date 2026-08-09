'use client'

/**
 * Радиальная витрина работ: логотип в центре, работы студентов — сферы
 * свободно и медленно гуляют по всему экрану (постоянная скорость + отскок
 * от границ), не реагируя на курсор. Луч из центра каждый кадр
 * пересчитывается к текущей позиции сферы. Клик открывает детали в модалке.
 */

import { useLayoutEffect, useRef, useState } from 'react'
import { Modal } from '@/shared/ui/Modal'
import type { PortfolioLinks } from '@/entities/portfolio'
import { pluralizeRu } from '@/shared/lib/pluralizeRu'
import styles from './PortfolioConstellation.module.scss'

export type ConstellationItem = {
	id: string
	title: string
	description: string
	screenshots: string[]
	links: PortfolioLinks
	studentName: string
	direction: string
	monthsOfStudy: number | null
	totalMonths: number | null
}

export type ConstellationRing = {
	groupId: string
	groupName: string
	items: ConstellationItem[]
}

type ConstellationNode = {
	id: string
	item: ConstellationItem
	groupName: string
	size: number
	startX: number
	startY: number
}

type NodePhysics = {
	x: number
	y: number
	vx: number
	vy: number
}

const BASE_RADIUS = 16
const RING_GAP = 11
const BASE_NODE_SIZE = 8
const NODE_SHRINK = 0.7
const MIN_NODE_SIZE = 4.5

/** Скорость свободного блуждания — vmin/кадр (медленно, как у PlexusBackground) */
const WANDER_SPEED = 0.045

function buildNodes(rings: ConstellationRing[]): ConstellationNode[] {
	let previousRadius = 0
	const nodes: ConstellationNode[] = []

	rings.forEach((ring, ringIndex) => {
		const size = Math.max(
			MIN_NODE_SIZE,
			BASE_NODE_SIZE - ringIndex * NODE_SHRINK,
		)
		const requiredRadius = (ring.items.length * size) / (2 * Math.PI) / 0.85
		const radius = Math.max(
			previousRadius + RING_GAP,
			BASE_RADIUS + ringIndex * RING_GAP,
			requiredRadius,
		)
		previousRadius = radius

		const angleOffset = ringIndex * 37

		ring.items.forEach((item, k) => {
			const angleDeg = angleOffset + (360 / ring.items.length) * k
			const angleRad = (angleDeg * Math.PI) / 180

			nodes.push({
				id: item.id,
				item,
				groupName: ring.groupName,
				size,
				startX: radius * Math.cos(angleRad),
				startY: radius * Math.sin(angleRad),
			})
		})
	})

	return nodes
}

export function PortfolioConstellation({
	rings,
}: {
	rings: ConstellationRing[]
}) {
	const [hoveredId, setHoveredId] = useState<string | null>(null)
	const [selected, setSelected] = useState<ConstellationItem | null>(null)

	const nodes = buildNodes(rings)

	const physicsRef = useRef(new Map<string, NodePhysics>())
	const nodeElRefs = useRef(new Map<string, HTMLDivElement>())
	const rayElRefs = useRef(new Map<string, HTMLSpanElement>())
	const pausedRef = useRef(false)
	const stageRef = useRef<HTMLDivElement>(null)
	const centerPxRef = useRef({ vmin: 1, halfW: 50, halfH: 50 })

	useLayoutEffect(() => {
		pausedRef.current = hoveredId !== null || selected !== null
	}, [hoveredId, selected])

	useLayoutEffect(() => {
		const physics = physicsRef.current
		physics.clear()

		function paint(nodeId: string, x: number, y: number) {
			const el = nodeElRefs.current.get(nodeId)
			if (el) {
				el.style.transform = `translate(${x}vmin, ${y}vmin) translate(-50%, -50%)`
			}

			const ray = rayElRefs.current.get(nodeId)
			if (ray) {
				const length = Math.hypot(x, y)
				const angle = (Math.atan2(y, x) * 180) / Math.PI
				ray.style.width = `${length}vmin`
				ray.style.transform = `rotate(${angle}deg)`
			}
		}

		function updateCenterPx() {
			const rect = stageRef.current?.getBoundingClientRect()
			if (!rect) return
			const vmin = Math.min(window.innerWidth, window.innerHeight) / 100
			centerPxRef.current = {
				vmin,
				halfW: rect.width / 2 / vmin,
				halfH: rect.height / 2 / vmin,
			}
		}

		updateCenterPx()

		for (const node of nodes) {
			const angle = Math.random() * Math.PI * 2
			physics.set(node.id, {
				x: node.startX,
				y: node.startY,
				vx: Math.cos(angle) * WANDER_SPEED,
				vy: Math.sin(angle) * WANDER_SPEED,
			})
			paint(node.id, node.startX, node.startY)
		}

		window.addEventListener('resize', updateCenterPx)

		let animId = 0
		let destroyed = false

		function tick() {
			if (destroyed) return

			if (!pausedRef.current) {
				const { halfW, halfH } = centerPxRef.current

				for (const node of nodes) {
					const state = physics.get(node.id)
					if (!state) continue

					const margin = node.size / 2
					const maxX = halfW - margin
					const maxY = halfH - margin

					// Автономно гуляет и отскакивает от границ, курсор не влияет
					state.x += state.vx
					state.y += state.vy

					if (state.x < -maxX) {
						state.x = -maxX
						state.vx = Math.abs(state.vx)
					} else if (state.x > maxX) {
						state.x = maxX
						state.vx = -Math.abs(state.vx)
					}

					if (state.y < -maxY) {
						state.y = -maxY
						state.vy = Math.abs(state.vy)
					} else if (state.y > maxY) {
						state.y = maxY
						state.vy = -Math.abs(state.vy)
					}

					paint(node.id, state.x, state.y)
				}
			}

			animId = requestAnimationFrame(tick)
		}

		animId = requestAnimationFrame(tick)

		return () => {
			destroyed = true
			if (animId) cancelAnimationFrame(animId)
			window.removeEventListener('resize', updateCenterPx)
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [rings])

	function openItem(item: ConstellationItem) {
		setSelected(item)
	}

	function buildRingBackground(months: number, total: number): string {
		const percent = Math.min(100, Math.round((months / total) * 100))
		return `conic-gradient(#a78bfa ${percent}%, #2a2e4d ${percent}%)`
	}

	const linkRows = selected
		? ([
				selected.links.project
					? { label: 'Проект', href: selected.links.project }
					: null,
				selected.links.github
					? { label: 'GitHub', href: selected.links.github }
					: null,
				selected.links.linkedin
					? { label: 'LinkedIn', href: selected.links.linkedin }
					: null,
			].filter(Boolean) as { label: string; href: string }[])
		: []

	return (
		<div className={styles.stage} ref={stageRef}>
			<div className={styles.center}>
				<span className={styles.centerLabel}>MetaLabs</span>
			</div>

			{nodes.length === 0 ? (
				<p className={styles.empty}>Пока нет опубликованных работ</p>
			) : (
				<div className={styles.field}>
					{nodes.map(node => {
						const active = hoveredId === node.id

						return (
							<div key={node.id} className={styles.spoke}>
								<span
									ref={el => {
										if (el) rayElRefs.current.set(node.id, el)
										else rayElRefs.current.delete(node.id)
									}}
									className={[
										styles.ray,
										active ? styles.rayActive : '',
									]
										.filter(Boolean)
										.join(' ')}
									aria-hidden
								>
									<span className={styles.rayBeam} />
								</span>
								<div
									ref={el => {
										if (el) nodeElRefs.current.set(node.id, el)
										else nodeElRefs.current.delete(node.id)
									}}
									className={styles.nodeCenter}
								>
									<button
										type='button'
										className={[
											styles.node,
											active ? styles.nodeActive : '',
										]
											.filter(Boolean)
											.join(' ')}
										style={{
											width: `${node.size}vmin`,
											height: `${node.size}vmin`,
										}}
										onMouseEnter={() => setHoveredId(node.id)}
										onMouseLeave={() => setHoveredId(null)}
										onFocus={() => setHoveredId(node.id)}
										onBlur={() => setHoveredId(null)}
										onClick={() => openItem(node.item)}
										aria-label={`${node.item.title} — ${node.item.studentName}`}
									>
										{node.item.screenshots[0] ? (
											// eslint-disable-next-line @next/next/no-img-element
											<img
												className={styles.thumb}
												src={node.item.screenshots[0]}
												alt=''
											/>
										) : null}
									</button>

									{active ? (
										<div className={styles.tooltip}>
											<strong>{node.item.title}</strong>
											<span>{node.item.studentName}</span>
											<span className={styles.tooltipGroup}>
												{node.groupName}
											</span>
										</div>
									) : null}
								</div>
							</div>
						)
					})}
				</div>
			)}

			<Modal open={selected !== null} onClose={() => setSelected(null)} title=''>
				{selected ? (
					<div className={styles.detail}>
						<div className={styles.detailStudent}>
							{selected.monthsOfStudy !== null &&
							selected.totalMonths !== null ? (
								<div
									className={styles.ringWrap}
									style={{
										background: buildRingBackground(
											selected.monthsOfStudy,
											selected.totalMonths,
										),
									}}
								>
									<div className={styles.ringHole}>
										<span className={styles.ringValue}>
											{selected.monthsOfStudy}
										</span>
										<span className={styles.ringUnit}>мес.</span>
									</div>
								</div>
							) : null}

							<div>
								<p className={styles.detailStudentName}>
									{selected.studentName}
								</p>
								<p className={styles.detailStudentMeta}>
									{selected.direction}
									{selected.monthsOfStudy !== null
										? ` · ${selected.monthsOfStudy} ${pluralizeRu(selected.monthsOfStudy, 'месяц', 'месяца', 'месяцев')} обучения`
										: null}
								</p>
							</div>
						</div>

						<div className={styles.detailProject}>
							<p className={styles.detailProjectTitle}>{selected.title}</p>
							<p className={styles.detailDescription}>
								{selected.description}
							</p>

							{linkRows.length > 0 ? (
								<div className={styles.detailLinks}>
									{linkRows.map(link => (
										<a
											key={link.label}
											className={styles.detailLink}
											href={link.href}
											target='_blank'
											rel='noopener noreferrer'
										>
											{link.label} ↗
										</a>
									))}
								</div>
							) : null}
						</div>
					</div>
				) : null}
			</Modal>
		</div>
	)
}
