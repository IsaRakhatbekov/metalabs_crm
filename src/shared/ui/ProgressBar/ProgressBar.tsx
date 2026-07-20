/** Общий прогресс-бар в процентах — один стиль на всё приложение. */

import styles from './ProgressBar.module.scss'

type ProgressBarProps = {
	value: number
	label?: string
}

function clampPercent(value: number): number {
	if (!Number.isFinite(value)) return 0
	return Math.min(100, Math.max(0, Math.round(value)))
}

export function ProgressBar({ value, label }: ProgressBarProps) {
	const percent = clampPercent(value)

	return (
		<div className={styles.root}>
			{label ? <span className={styles.label}>{label}</span> : null}
			<div className={styles.row}>
				<div
					className={styles.track}
					role='progressbar'
					aria-valuenow={percent}
					aria-valuemin={0}
					aria-valuemax={100}
					aria-label={label ?? `Прогресс ${percent}%`}
				>
					<span className={styles.fill} style={{ width: `${percent}%` }} />
				</div>
				<span className={styles.value}>{percent}%</span>
			</div>
		</div>
	)
}
