/** Отчёт директора: кто когда пришёл (фото-отметка) + кто сейчас не отметился. */

import type { MissingCheckIn } from '../model/detectMissingCheckIns'
import type { EmployeeCheckInFull } from '../model/types'
import styles from './EmployeeAttendanceReport.module.scss'

function formatDate(value: string): string {
	const [year, month, day] = value.split('-')
	if (!year || !month || !day) return value
	return `${day}.${month}.${year}`
}

function formatTime(iso: string): string {
	return new Date(iso).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
}

type EmployeeAttendanceReportProps = {
	checkIns: EmployeeCheckInFull[]
	missing: MissingCheckIn[]
}

export function EmployeeAttendanceReport({ checkIns, missing }: EmployeeAttendanceReportProps) {
	return (
		<div className={styles.root}>
			{missing.length > 0 ? (
				<section className={styles.alertSection}>
					<h2 className={styles.alertTitle}>Не отметились сегодня</h2>
					<ul className={styles.alertList}>
						{missing.map(item => (
							<li key={`${item.employeeId}-${item.lessonId}`} className={styles.alertItem}>
								<span className={styles.alertName}>{item.employeeName}</span>
								<span className={styles.alertMeta}>
									{item.groupName} · урок в {item.scheduledTime} · нет отметки уже{' '}
									{item.minutesOverdue} мин.
								</span>
							</li>
						))}
					</ul>
				</section>
			) : null}

			<section className={styles.section}>
				<h2 className={styles.sectionTitle}>История отметок</h2>
				{checkIns.length === 0 ? (
					<p className={styles.empty}>Отметок пока нет</p>
				) : (
					<div className={styles.tableFrame}>
						<table className={styles.table}>
							<thead>
								<tr>
									<th scope='col'>Дата</th>
									<th scope='col'>Сотрудник</th>
									<th scope='col'>Группа</th>
									<th scope='col'>Урок в</th>
									<th scope='col'>Отметился в</th>
									<th scope='col'>Статус</th>
								</tr>
							</thead>
							<tbody>
								{checkIns.map(item => (
									<tr key={item.id}>
										<td>{formatDate(item.date)}</td>
										<td>{item.employeeName}</td>
										<td>{item.groupName}</td>
										<td>{item.scheduledTime}</td>
										<td>{formatTime(item.checkedInAt)}</td>
										<td>
											<span
												className={[
													styles.badge,
													item.status === 'late' ? styles.badgeLate : styles.badgeOnTime,
												].join(' ')}
											>
												{item.status === 'late' ? `Опоздал на ${item.minutesLate} мин.` : 'Вовремя'}
											</span>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				)}
			</section>
		</div>
	)
}
