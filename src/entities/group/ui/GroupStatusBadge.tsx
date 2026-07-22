/** Бейдж статуса группы. */

import { GROUP_STATUS_LABEL } from '../model/groupStatus'
import type { GroupStatus } from '../model/types'
import styles from './GroupStatusBadge.module.scss'

type GroupStatusBadgeProps = {
	status: GroupStatus
	className?: string
}

export function GroupStatusBadge({ status, className }: GroupStatusBadgeProps) {
	return (
		<span
			className={[styles.badge, styles[`status_${status}`], className]
				.filter(Boolean)
				.join(' ')}
		>
			{GROUP_STATUS_LABEL[status]}
		</span>
	)
}
