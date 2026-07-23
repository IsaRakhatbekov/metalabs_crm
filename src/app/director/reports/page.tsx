/** Хаб отчётов директора: выбор типа отчёта. */

import Link from 'next/link'
import styles from './page.module.scss'

const REPORTS = [
	{
		href: '/director/reports/group',
		title: 'По группе',
		meta: 'Прогресс, риск, допуск, оплаты',
	},
	{
		href: '/director/reports/student',
		title: 'По студенту',
		meta: 'Учёба, допуск, оплаты',
	},
	{
		href: '/director/reports/admission',
		title: 'Допуск на стажировку',
		meta: 'Порог 95% · посещаемость, ДЗ, экзамены',
	},
	{
		href: '/director/reports/finance',
		title: 'Финансы за месяц',
		meta: 'План, сбор, должники, динамика',
	},
] as const

export default function DirectorReportsPage() {
	return (
		<section className={styles.page}>
			<header className={styles.header}>
				<h1 className={styles.title}>Отчёты</h1>
			</header>

			<ul className={styles.hubList}>
				{REPORTS.map(report => (
					<li key={report.href}>
						<Link href={report.href} className={styles.hubCard}>
							<span className={styles.hubTitle}>{report.title}</span>
							<span className={styles.hubMeta}>{report.meta}</span>
						</Link>
					</li>
				))}
			</ul>
		</section>
	)
}
