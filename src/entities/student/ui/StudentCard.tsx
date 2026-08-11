import { EmailIcon, PhoneIcon } from '@/shared/ui/icons'
import type { StudentFull } from '../model/types'
import styles from './StudentCard.module.scss'

const statusLabel = {
	active: 'Активен',
	completed: 'Завершил курс',
	expelled: 'Отчислен',
} as const

type StudentCardProps = {
	student: StudentFull
	groupName?: string
}

function getInitials(fullName: string) {
	return fullName
		.split(' ')
		.slice(0, 2)
		.map(part => part[0])
		.join('')
		.toUpperCase()
}

export function StudentCard({ student, groupName }: StudentCardProps) {
	return (
		<article className={styles.card}>
			<div className={styles.header}>
				<span className={styles.avatarWrap}>
					{student.avatarUrl ? (
						<img
							src={student.avatarUrl}
							alt={student.fullName}
							className={styles.avatarPhoto}
						/>
					) : (
						<span className={styles.avatar} aria-hidden>
							{getInitials(student.fullName)}
						</span>
					)}
				</span>
			</div>

			<div className={styles.identity}>
				<h2 className={styles.name}>{student.fullName}</h2>
			</div>

			<div className={styles.details}>
				<div className={styles.detail}>
					<span className={styles.detailLabel}>Группа</span>
					<span className={styles.detailValue}>
						{groupName ?? 'Без группы'}
					</span>
				</div>
				<div className={styles.detail}>
					<span className={styles.detailLabel}>Статус</span>
					<span className={styles.detailValue}>
						{statusLabel[student.status]}
					</span>
				</div>
				<div className={styles.detail}>
					<span className={styles.detailLabel}>Родитель</span>
					<span className={styles.detailValue}>
						{student.parentContacts.name}
					</span>
				</div>
				<div className={styles.detail}>
					<span className={styles.detailLabel}>Тел. родителя</span>
					<span className={styles.detailValue}>
						<span className={styles.contact}>
							<PhoneIcon size={16} className={styles.contactIcon} />
							{student.parentContacts.phone}
						</span>
					</span>
				</div>
			</div>

			<div className={styles.contacts}>
				<p className={styles.contact}>
					<EmailIcon size={18} className={styles.contactIcon} />
					<span>{student.gmail}</span>
				</p>
				<p className={styles.contact}>
					<PhoneIcon size={18} className={styles.contactIcon} />
					<span>{student.phone}</span>
				</p>
			</div>
		</article>
	)
}
