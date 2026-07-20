import Link from 'next/link'
import styles from './page.module.scss'

export default function ManagerPage() {
	return (
		<div className={styles.page}>
			<section className={styles.banner}>
				<p className={styles.eyebrow}>MetaLabs CRM</p>
				<h1 className={styles.title}>Добро пожаловать!</h1>
				<p className={styles.subtitle}>
					Управляйте группами и студентами в одном месте — быстро и удобно.
				</p>
			</section>

			<div className={styles.cards}>
				<Link href='/manager/groups' className={styles.card}>
					<h2 className={styles.cardTitle}>Группы</h2>
					<p className={styles.cardText}>
						Создавайте группы, настраивайте расписание и назначайте менторов.
					</p>
					<span className={styles.cardAction}>Перейти →</span>
				</Link>
				<Link href='/manager/students' className={styles.card}>
					<h2 className={styles.cardTitle}>Студенты</h2>
					<p className={styles.cardText}>
						Ведите базу студентов, контакты родителей и привязку к группам.
					</p>
					<span className={styles.cardAction}>Перейти →</span>
				</Link>
				<Link href='/manager/calendar' className={styles.card}>
					<h2 className={styles.cardTitle}>Календарь</h2>
					<p className={styles.cardText}>
						Смотрите уроки всех групп и старты новых потоков по месяцам.
					</p>
					<span className={styles.cardAction}>Перейти →</span>
				</Link>
			</div>
		</div>
	)
}