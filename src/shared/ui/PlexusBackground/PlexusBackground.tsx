'use client'

/**
 * Plexus — сеть точек и линий на Canvas2D (как на Broksoft login).
 * Без внешних зависимостей, DPI-aware, курсор отталкивает узлы.
 */

import { useEffect, useRef } from 'react'
import styles from './PlexusBackground.module.scss'

const MAX_NODES = 150
const NODE_DENSITY = 15_000
const MAX_DISTANCE = 120
const MAX_DISTANCE_SQ = MAX_DISTANCE * MAX_DISTANCE
const CURSOR_DISTANCE = 150
const CURSOR_DISTANCE_SQ = CURSOR_DISTANCE * CURSOR_DISTANCE

/** Акценты MetaLabs: primary + мягкий лавандовый */
const COLORS = ['rgba(124,77,255,0.75)', 'rgba(167,139,250,0.7)']

type PlexusNode = {
	x: number
	y: number
	vx: number
	vy: number
	px: number
	py: number
	r: number
	color: string
}

function createNode(w: number, h: number): PlexusNode {
	return {
		x: Math.random() * w,
		y: Math.random() * h,
		vx: -0.5 + Math.random(),
		vy: -0.5 + Math.random(),
		px: 0,
		py: 0,
		r: 1 + Math.random() * 0.5,
		color: COLORS[Math.random() < 0.5 ? 0 : 1],
	}
}

export function PlexusBackground() {
	const canvasRef = useRef<HTMLCanvasElement>(null)
	const aliveRef = useRef(false)

	useEffect(() => {
		const maybeCanvas = canvasRef.current
		if (!maybeCanvas) return
		if (aliveRef.current) return
		aliveRef.current = true

		const maybeCtx = maybeCanvas.getContext('2d', { alpha: true })
		if (!maybeCtx) return

		const canvas = maybeCanvas
		const ctx = maybeCtx

		let dpr = window.devicePixelRatio || 1
		let W = window.innerWidth
		let H = window.innerHeight
		let cursorX = -9999
		let cursorY = -9999
		let animId = 0
		let resizeTimer = 0
		let destroyed = false

		function resize() {
			dpr = window.devicePixelRatio || 1
			W = window.innerWidth
			H = window.innerHeight
			canvas.width = Math.round(W * dpr)
			canvas.height = Math.round(H * dpr)
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
		}

		resize()

		const count = Math.min(MAX_NODES, Math.floor((W * H) / NODE_DENSITY))
		const nodes: PlexusNode[] = []
		for (let i = 0; i < count; i++) {
			nodes.push(createNode(W, H))
		}

		function drawFrame() {
			ctx.clearRect(0, 0, W, H)
			ctx.lineWidth = 1

			for (let i = 0; i < nodes.length; i++) {
				const a = nodes[i]

				for (let j = i + 1; j < nodes.length; j++) {
					const b = nodes[j]
					const dx = b.x - a.x
					const dy = b.y - a.y
					const dSq = dx * dx + dy * dy

					if (dSq < MAX_DISTANCE_SQ) {
						const alpha = 1 - Math.sqrt(dSq) / MAX_DISTANCE
						ctx.strokeStyle = `rgba(124,132,148,${alpha * 0.85})`
						ctx.beginPath()
						ctx.moveTo(a.x, a.y)
						ctx.lineTo(b.x, b.y)
						ctx.stroke()
					}
				}

				const cdx = a.x - cursorX
				const cdy = a.y - cursorY
				const cdSq = cdx * cdx + cdy * cdy

				if (cdSq < CURSOR_DISTANCE_SQ) {
					const alpha = 1 - Math.sqrt(cdSq) / CURSOR_DISTANCE
					ctx.strokeStyle = `rgba(230,232,240,${alpha * 0.9})`
					ctx.beginPath()
					ctx.moveTo(a.x, a.y)
					ctx.lineTo(cursorX, cursorY)
					ctx.stroke()
				}
			}

			for (let i = 0; i < nodes.length; i++) {
				const n = nodes[i]
				ctx.fillStyle = n.color
				ctx.beginPath()
				ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2)
				ctx.fill()
			}
		}

		function updatePhysics() {
			for (let i = 0; i < nodes.length; i++) {
				const n = nodes[i]
				n.px *= 0.98
				n.py *= 0.98
				n.x += n.vx + n.px
				n.y += n.vy + n.py

				if (n.x < n.r) {
					n.x = n.r
					n.vx = -n.vx
				} else if (n.x > W - n.r) {
					n.x = W - n.r
					n.vx = -n.vx
				}

				if (n.y < n.r) {
					n.y = n.r
					n.vy = -n.vy
				} else if (n.y > H - n.r) {
					n.y = H - n.r
					n.vy = -n.vy
				}

				const cdx = n.x - cursorX
				const cdy = n.y - cursorY
				const cdSq = cdx * cdx + cdy * cdy

				if (cdSq < CURSOR_DISTANCE_SQ && cdSq > 0) {
					const dist = Math.sqrt(cdSq)
					const force = (1 - dist / CURSOR_DISTANCE) * 0.02
					n.px += (cdx / dist) * force
					n.py += (cdy / dist) * force
				}
			}
		}

		function loop() {
			if (destroyed) return
			updatePhysics()
			drawFrame()
			animId = requestAnimationFrame(loop)
		}

		animId = requestAnimationFrame(loop)

		function onMouseMove(event: MouseEvent) {
			cursorX = event.clientX
			cursorY = event.clientY
		}

		function onMouseLeave() {
			cursorX = -9999
			cursorY = -9999
		}

		function onResize() {
			if (resizeTimer) clearTimeout(resizeTimer)
			resizeTimer = window.setTimeout(() => {
				resize()
				const target = Math.min(
					MAX_NODES,
					Math.floor((W * H) / NODE_DENSITY),
				)
				while (nodes.length > target) nodes.pop()
				while (nodes.length < target) nodes.push(createNode(W, H))
				for (const n of nodes) {
					if (n.x > W) n.x = Math.random() * W
					if (n.y > H) n.y = Math.random() * H
				}
			}, 150)
		}

		function onFocusIn(event: FocusEvent) {
			if (event.target instanceof HTMLInputElement) {
				canvas.classList.add(styles.blur)
			}
		}

		function onFocusOut(event: FocusEvent) {
			if (event.target instanceof HTMLInputElement) {
				canvas.classList.remove(styles.blur)
			}
		}

		window.addEventListener('mousemove', onMouseMove)
		window.addEventListener('mouseleave', onMouseLeave)
		window.addEventListener('resize', onResize)
		document.addEventListener('focusin', onFocusIn)
		document.addEventListener('focusout', onFocusOut)

		let dprMql = window.matchMedia(`(resolution: ${dpr}dppx)`)

		function onDprChange() {
			dprMql.removeEventListener('change', onDprChange)
			resize()
			dprMql = window.matchMedia(
				`(resolution: ${window.devicePixelRatio}dppx)`,
			)
			dprMql.addEventListener('change', onDprChange)
		}

		dprMql.addEventListener('change', onDprChange)

		return () => {
			destroyed = true
			aliveRef.current = false
			if (animId) cancelAnimationFrame(animId)
			if (resizeTimer) clearTimeout(resizeTimer)
			window.removeEventListener('mousemove', onMouseMove)
			window.removeEventListener('mouseleave', onMouseLeave)
			window.removeEventListener('resize', onResize)
			document.removeEventListener('focusin', onFocusIn)
			document.removeEventListener('focusout', onFocusOut)
			dprMql.removeEventListener('change', onDprChange)
		}
	}, [])

	return (
		<canvas
			ref={canvasRef}
			aria-hidden
			tabIndex={-1}
			className={styles.canvas}
		/>
	)
}
