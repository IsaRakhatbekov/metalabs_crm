'use client'

/**
 * Радиальная витрина работ: логотип в центре, работы студентов — сферы
 * свободно и медленно гуляют по всему экрану. У каждой сферы есть невидимый
 * "двойник" (ghost) — он всегда автономно блуждает (постоянная скорость +
 * отскок от границ), никогда не останавливается и не реагирует на курсор.
 * Видимая сфера обычно совпадает с двойником, но рядом с курсором тянется
 * к нему магнитом; как только курсор уходит — плавно догоняет двойника
 * (который всё это время продолжал гулять) и снова сливается с ним, так что
 * блуждание продолжается бесшовно. Луч из центра каждый кадр пересчитывается
 * к текущей видимой позиции. Клик открывает детали в модалке.
 */

import { useLayoutEffect, useRef, useState } from 'react'
import { Modal } from '@/shared/ui/Modal'
import type { PortfolioLinks } from '@/entities/portfolio'
import styles from './PortfolioConstellation.module.scss'

export type ConstellationItem = {
	id: string
	title: string
	description: string
	screenshots: string[]
	links: PortfolioLinks
	studentName: string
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
	/** видимая (рендерящаяся) позиция */
	x: number
	y: number
	vx: number
	vy: number
	/** двойник — автономно блуждает всегда, независимо от курсора */
	gx: number
	gy: number
	gvx: number
	gvy: number
}

const BASE_RADIUS = 16
const RING_GAP = 11
const BASE_NODE_SIZE = 8
const NODE_SHRINK = 0.7
const MIN_NODE_SIZE = 4.5

/** Скорость свободного блуждания — vmin/кадр (медленно, как у PlexusBackground) */
const WANDER_SPEED = 0.045

/** Пружина видимой сферы к цели (двойнику или курсору) и затухание — за кадр */
const FOLLOW_SPRING = 0.02
const MAGNET_SPRING = 0.05
const FOLLOW_DAMPING = 0.88

/** Магнит: сфера тянется к курсору, если он ближе MAGNET_RADIUS (vmin) */
const MAGNET_RADIUS = 16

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
	const [activeShot, setActiveShot] = useState(0)

	const nodes = buildNodes(rings)

	const physicsRef = useRef(new Map<string, NodePhysics>())
	const nodeElRefs = useRef(new Map<string, HTMLDivElement>())
	const rayElRefs = useRef(new Map<string, HTMLSpanElement>())
	const pausedRef = useRef(false)
	const stageRef = useRef<HTMLDivElement>(null)
	const cursorRef = useRef({ x: Infinity, y: Infinity })
	const centerPxRef = useRef({ cx: 0, cy: 0, vmin: 1, halfW: 50, halfH: 50 })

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
				cx: rect.left + rect.width / 2,
				cy: rect.top + rect.height / 2,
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
				vx: 0,
				vy: 0,
				gx: node.startX,
				gy: node.startY,
				gvx: Math.cos(angle) * WANDER_SPEED,
				gvy: Math.sin(angle) * WANDER_SPEED,
			})
			paint(node.id, node.startX, node.startY)
		}

		function onMouseMove(event: MouseEvent) {
			const { cx, cy, vmin } = centerPxRef.current
			cursorRef.current = {
				x: (event.clientX - cx) / vmin,
				y: (event.clientY - cy) / vmin,
			}
		}

		function onMouseLeave() {
			cursorRef.current = { x: Infinity, y: Infinity }
		}

		window.addEventListener('resize', updateCenterPx)
		window.addEventListener('mousemove', onMouseMove)
		window.addEventListener('mouseleave', onMouseLeave)

		let animId = 0
		let destroyed = false

		function tick() {
			if (destroyed) return

			if (!pausedRef.current) {
				const cursor = cursorRef.current
				const { halfW, halfH } = centerPxRef.current

				for (const node of nodes) {
					const state = physics.get(node.id)
					if (!state) continue

					const margin = node.size / 2
					const maxX = halfW - margin
					const maxY = halfH - margin

					// Двойник всегда автономно гуляет и отскакивает от границ
					state.gx += state.gvx
					state.gy += state.gvy

					if (state.gx < -maxX) {
						state.gx = -maxX
						state.gvx = Math.abs(state.gvx)
					} else if (state.gx > maxX) {
						state.gx = maxX
						state.gvx = -Math.abs(state.gvx)
					}

					if (state.gy < -maxY) {
						state.gy = -maxY
						state.gvy = Math.abs(state.gvy)
					} else if (state.gy > maxY) {
						state.gy = maxY
						state.gvy = -Math.abs(state.gvy)
					}

					// Видимая сфера тянется к курсору рядом с ним, иначе — к двойнику
					const cdx = cursor.x - state.x
					const cdy = cursor.y - state.y
					const cDist = Math.hypot(cdx, cdy)

					let targetX = state.gx
					let targetY = state.gy
					let spring = FOLLOW_SPRING

					if (cDist < MAGNET_RADIUS) {
						const pull = 1 - cDist / MAGNET_RADIUS
						targetX = state.gx + (cursor.x - state.gx) * pull
						targetY = state.gy + (cursor.y - state.gy) * pull
						spring = FOLLOW_SPRING + (MAGNET_SPRING - FOLLOW_SPRING) * pull
					}

					state.vx = (state.vx + (targetX - state.x) * spring) * FOLLOW_DAMPING
					state.vy = (state.vy + (targetY - state.y) * spring) * FOLLOW_DAMPING

					state.x += state.vx
					state.y += state.vy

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
			window.removeEventListener('mousemove', onMouseMove)
			window.removeEventListener('mouseleave', onMouseLeave)
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [rings])

	function openItem(item: ConstellationItem) {
		setActiveShot(0)
		setSelected(item)
	}

	const shots = selected?.screenshots ?? []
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

			<Modal
				open={selected !== null}
				onClose={() => setSelected(null)}
				title={selected?.title ?? ''}
				size='lg'
			>
				{selected ? (
					<div className={styles.detail}>
						<p className={styles.detailMeta}>{selected.studentName}</p>

						{shots[activeShot] ? (
							// eslint-disable-next-line @next/next/no-img-element
							<img
								className={styles.detailImage}
								src={shots[activeShot]}
								alt={`${selected.title} — фото ${activeShot + 1}`}
							/>
						) : null}

						{shots.length > 1 ? (
							<div className={styles.detailNav}>
								<button
									type='button'
									className={styles.detailNavButton}
									onClick={() =>
										setActiveShot(index =>
											index === 0 ? shots.length - 1 : index - 1,
										)
									}
								>
									Назад
								</button>
								<p className={styles.detailCounter}>
									{activeShot + 1} / {shots.length}
								</p>
								<button
									type='button'
									className={styles.detailNavButton}
									onClick={() =>
										setActiveShot(index =>
											index === shots.length - 1 ? 0 : index + 1,
										)
									}
								>
									Дальше
								</button>
							</div>
						) : null}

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
				) : null}
			</Modal>
		</div>
	)
}
