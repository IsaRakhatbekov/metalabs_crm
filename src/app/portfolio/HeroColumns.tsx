/** Hero-колонны: V-профиль (высокие по краям, ниже к центру). */

import type { CSSProperties } from 'react'
import styles from './HeroColumns.module.scss'

const COLUMN_COUNT = 22

function columnHeightFactor(index: number, total: number): number {
	const mid = (total - 1) / 2
	const dist = Math.abs(index - mid) / mid
	return 0.18 + dist * 0.82
}

export function HeroColumns() {
	return (
		<div className={styles.root} aria-hidden>
			{Array.from({ length: COLUMN_COUNT }, (_, index) => (
				<span
					key={index}
					className={styles.col}
					style={
						{
							'--h': columnHeightFactor(index, COLUMN_COUNT),
						} as CSSProperties
					}
				/>
			))}
		</div>
	)
}
