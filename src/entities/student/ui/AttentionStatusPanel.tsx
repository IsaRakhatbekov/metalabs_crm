/** Баннер на профиле студента про пропуски подряд: активный эпизод (с кнопкой «отметить решённым») или уже решённый. */

import type { AttentionResolutionFull } from '@/entities/attention-resolution'
import { AttentionIcon } from '@/shared/ui/icons'
import { RISK_MISSED_LESSONS } from '../model/buildAttentionOverview'
import { ResolveAttentionButton } from './ResolveAttentionButton'
import styles from './AttentionStatusPanel.module.scss'

type AttentionStatusPanelProps = {
	studentId: string
	consecutiveMissedLessons: number
	resolution: AttentionResolutionFull | null
}

function formatRuDate(value: string): string {
	return new Date(value).toLocaleDateString('ru-RU', {
		day: 'numeric',
		month: 'long',
		year: 'numeric',
	})
}

function pluralizeLessons(count: number): string {
	const mod10 = count % 10
	const mod100 = count % 100
	if (mod10 === 1 && mod100 !== 11) return 'урок'
	if ([2, 3, 4].includes(mod10) && ![12, 13, 14].includes(mod100)) return 'урока'
	return 'уроков'
}

export function AttentionStatusPanel({
	studentId,
	consecutiveMissedLessons,
	resolution,
}: AttentionStatusPanelProps) {
	if (consecutiveMissedLessons === 0) return null

	const isResolved =
		resolution !== null &&
		resolution.consecutiveMissedLessonsAtResolution >= consecutiveMissedLessons

	if (resolution && isResolved) {
		return (
			<div className={styles.root} data-tone='ok'>
				<div className={styles.text}>
					<p className={styles.title}>Проблема с посещаемостью решена</p>
					<p className={styles.hint}>
						{resolution.resolvedByName}, {formatRuDate(resolution.resolvedAt)}
					</p>
				</div>
			</div>
		)
	}

	if (consecutiveMissedLessons < RISK_MISSED_LESSONS) return null

	return (
		<div className={styles.root} data-tone='danger'>
			<div className={styles.text}>
				<p className={styles.title}>
					<AttentionIcon size={16} />
					Пропустил {consecutiveMissedLessons} {pluralizeLessons(consecutiveMissedLessons)} подряд
				</p>
				{resolution ? (
					<p className={styles.hint}>
						Ранее решено: {resolution.resolvedByName}, {formatRuDate(resolution.resolvedAt)} — сейчас новый случай
					</p>
				) : null}
			</div>
			<ResolveAttentionButton studentId={studentId} />
		</div>
	)
}
