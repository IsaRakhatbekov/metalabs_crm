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
					<span className={styles.avatar} aria-hidden>
						{getInitials(student.fullName)}
					</span>
				</span>
			</div>

			<div className={styles.identity}>
				<h2 className={styles.name}>{student.fullName}</h2>
				<p className={styles.subtitle}>@{student.login}</p>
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
						{student.parentContacts.phone}
					</span>
				</div>
			</div>

			<div className={styles.contacts}>
				<p className={styles.contact}>
					<svg
						className={styles.contactIcon}
						viewBox='0 0 24 24'
						fill='none'
						aria-hidden
					>
						<path
							d='M4 6.5A1.5 1.5 0 0 1 5.5 5h13A1.5 1.5 0 0 1 20 6.5v11a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5v-11Z'
							stroke='currentColor'
							strokeWidth='1.6'
						/>
						<path
							d='m5 7 7 5 7-5'
							stroke='currentColor'
							strokeWidth='1.6'
							strokeLinecap='round'
							strokeLinejoin='round'
						/>
					</svg>
					<span>{student.gmail}</span>
				</p>
				<p className={styles.contact}>
					<svg
						className={styles.contactIcon}
						viewBox='0 0 24 24'
						fill='none'
						aria-hidden
					>
						<path
							d='M8.2 4.8c.4-.4 1-.5 1.5-.3l2.1.8c.6.2 1 .8.9 1.4l-.3 2.1a1.2 1.2 0 0 1-.7 1l-1.2.5a9.5 9.5 0 0 0 4.5 4.5l.5-1.2c.2-.4.7-.6 1.1-.7l2.1-.3c.6-.1 1.2.3 1.4.9l.8 2.1c.2.5 0 1.1-.4 1.5l-1.2 1.2c-.4.4-1 .6-1.6.5-3.3-.5-6.4-2.4-8.8-4.8S4.3 9.4 3.8 6.1c-.1-.6.1-1.2.5-1.6l1.2-1.2Z'
							stroke='currentColor'
							strokeWidth='1.6'
							strokeLinejoin='round'
						/>
					</svg>
					<span>{student.phone}</span>
				</p>
			</div>
		</article>
	)
}
