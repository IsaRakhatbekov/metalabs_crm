/** Публичная витрина школы: dark technical aesthetic + coverflow. */

import type { Metadata } from 'next'
import Link from 'next/link'
import {
	formatGroupScheduleDays,
	getGroups,
	type GroupFull,
} from '@/entities/group'
import { getHomeworks } from '@/entities/homework'
import { getLessons } from '@/entities/lesson'
import { getPortfolios } from '@/entities/portfolio'
import { getReviews } from '@/entities/review'
import { calcShowcaseStats, getStudents } from '@/entities/student'
import { WorksCoverflow } from './WorksCoverflow'
import { PartnersMarquee } from './PartnersMarquee'
import { AiToolsSection } from './AiToolsSection'
import { ShowcaseStatsBoard } from './ShowcaseStatsBoard'
import { HeroColumns } from './HeroColumns'
import {
	buildShowcaseAttendanceBars,
	buildShowcaseModeLines,
	calcSeriesTrend,
} from './buildShowcaseCharts'
import styles from './page.module.scss'

export const metadata: Metadata = {
	title: 'MetaLabs - школа программирования',
	description:
		'Курсы, портфолио студентов и результаты MetaLabs. Узнайте о школе и начните обучение.',
}

const GROUP_STATUS_PUBLIC: Partial<Record<GroupFull['status'], string>> = {
	planned: 'Скоро старт',
	active: 'Идёт обучение',
	completed: 'Выпуск',
}

function formatRuRange(start: string, end: string): string {
	const fmt = (value: string) => {
		const [y, m, d] = value.split('-')
		if (!y || !m || !d) return value
		return `${d}.${m}.${y}`
	}
	return `${fmt(start)} - ${fmt(end)}`
}

export default async function PortfolioShowcasePage() {
	const [groups, students, lessons, homeworks, portfolios, reviews] =
		await Promise.all([
			getGroups(),
			getStudents(),
			getLessons(),
			getHomeworks(),
			getPortfolios({ status: 'published' }),
			getReviews({ status: 'published' }),
		])

	const studentsById = new Map(students.map(student => [student.id, student]))
	const groupsById = new Map(groups.map(group => [group.id, group]))

	const courseGroups = groups
		.filter(group => group.status !== 'archived')
		.sort((a, b) => {
			const order = { active: 0, planned: 1, completed: 2, archived: 3 }
			return order[a.status] - order[b.status]
		})

	const activeGroups = groups.filter(group => group.status === 'active')
	const stats = calcShowcaseStats({
		students,
		lessons,
		homeworks,
		publishedWorks: portfolios.length,
	})

	const attendanceBars = buildShowcaseAttendanceBars(lessons)
	const modeLines = buildShowcaseModeLines(lessons)
	const attendanceTrend = calcSeriesTrend(attendanceBars.map(p => p.value))
	const modeTrend = calcSeriesTrend(
		modeLines.map(p => p.online + p.offline),
	)

	const coverflowSlides = portfolios
		.filter(item => item.screenshots[0])
		.map(portfolio => ({
			id: portfolio.id,
			title: portfolio.title,
			image: portfolio.screenshots[0]!,
			studentName: studentsById.get(portfolio.studentId)?.fullName,
			courseName: groupsById.get(portfolio.groupId)?.name,
		}))

	return (
		<div className={styles.page}>
			<header className={styles.topbar}>
				<div className={styles.topbarInner}>
					<Link href='/portfolio' className={styles.logo}>
						MetaLabs
					</Link>
					<nav className={styles.topNav} aria-label='Разделы'>
						<a href='#hero'>О школе</a>
						<a href='#works'>Работы</a>
						<a href='#courses'>Курсы</a>
						<a href='#reviews'>Отзывы</a>
					</nav>
					<div className={styles.topActions}>
						<Link href='/login' className={styles.linkQuiet}>
							Войти
						</Link>
						<Link href='/register' className={styles.btnNavCta}>
							Начать
							<span className={styles.btnNavCtaIcon} aria-hidden>
								↗
							</span>
						</Link>
					</div>
				</div>
			</header>

			<main>
				<section id='hero' className={styles.hero} aria-labelledby='hero-title'>
					<div className={styles.heroGlow} aria-hidden />
					<HeroColumns />
					<div className={styles.heroInner}>
						<h1 id='hero-title' className={styles.heroTitle}>
							От первого урока до стажировки
						</h1>
						<p className={styles.heroLead}>
							Живые группы, проекты в портфолио и прозрачные цифры школы. Без
							воды - с результатом.
						</p>
						<div className={styles.heroCtas}>
							<a href='#works' className={styles.btnGhost}>
								<span className={styles.playIcon} aria-hidden />
								Смотреть работы
							</a>
							<Link href='/register' className={styles.btnSolid}>
								Записаться
								<span aria-hidden>→</span>
							</Link>
						</div>
					</div>

					<div id='works' className={styles.worksOverlay} aria-label='Работы'>
						<div className={styles.mockupFrame}>
							<div className={styles.mockupInner}>
								<div className={styles.mockupChrome}>
									<span className={styles.mockupDots} aria-hidden>
										<span />
										<span />
										<span />
									</span>
									<span className={styles.mockupPath}>
										metalabs / portfolio / works
									</span>
								</div>
								<WorksCoverflow slides={coverflowSlides} />
							</div>
						</div>
					</div>
				</section>

				<section
					id='partners'
					className={styles.partnersSection}
					aria-label='Партнёры'
				>
					<div className={styles.container}>
						<p className={styles.partnersLabel}>Нам доверяют</p>
					</div>
					<div className={styles.partnersCloud}>
						<PartnersMarquee />
					</div>
				</section>

				<AiToolsSection />

				<ShowcaseStatsBoard
					stats={stats}
					activeGroups={activeGroups.length}
					attendanceBars={attendanceBars}
					modeLines={modeLines}
					attendanceTrend={attendanceTrend}
					modeTrend={modeTrend}
				/>

				<section id='courses' className={styles.section}>
					<div className={styles.container}>
						<header className={styles.sectionHead}>
							<span className={styles.badge}>Курсы</span>
							<h2 className={styles.sectionTitle}>Курсы и группы</h2>
							<p className={styles.sectionLead}>
								Выберите направление - регистрация открывает кабинет студента
							</p>
						</header>
						<ul className={styles.courseList}>
							{courseGroups.map(group => (
								<li key={group.id} className={styles.courseRow}>
									<div className={styles.courseMain}>
										<span className={styles.courseStatus}>
											{GROUP_STATUS_PUBLIC[group.status] ?? group.status}
										</span>
										<h3 className={styles.courseName}>{group.name}</h3>
										<p className={styles.courseMeta}>
											{formatGroupScheduleDays(group.schedule.days)} ·{' '}
											{group.schedule.time} · {group.students.length} студ.
										</p>
									</div>
									<div className={styles.courseSide}>
										<p className={styles.courseMentor}>{group.mentor.name}</p>
										<p className={styles.courseDates}>
											{formatRuRange(group.dates.start, group.dates.end)}
										</p>
										<Link href='/register' className={styles.btnOutline}>
											Записаться
										</Link>
									</div>
								</li>
							))}
						</ul>
					</div>
				</section>

				<section id='reviews' className={styles.section}>
					<div className={styles.container}>
						<header className={styles.sectionHead}>
							<span className={styles.badge}>Отзывы</span>
							<h2 className={styles.sectionTitle}>Что говорят после курса</h2>
							<p className={styles.sectionLead}>
								Короткие отзывы студентов по направлениям
							</p>
						</header>
						{reviews.length === 0 ? (
							<p className={styles.empty}>Пока нет отзывов</p>
						) : (
							<ul className={styles.reviewList}>
								{reviews.slice(0, 4).map(review => (
									<li key={review.id} className={styles.review}>
										<p className={styles.reviewText}>{review.text}</p>
										<footer className={styles.reviewFoot}>
											<span className={styles.reviewAuthor}>
												{review.authorName}
											</span>
											<span className={styles.reviewCourse}>
												{review.courseLabel}
											</span>
										</footer>
									</li>
								))}
							</ul>
						)}
					</div>
				</section>

				<section className={styles.closing}>
					<div className={styles.spotlight} aria-hidden />
					<div className={styles.closingInner}>
						<h2 className={styles.closingTitle}>Готовы начать</h2>
						<p className={styles.closingLead}>
							Регистрация займёт минуту. Дальше - группа, уроки и портфолио.
						</p>
						<Link href='/register' className={styles.btnPrimary}>
							Записаться
						</Link>
					</div>
				</section>
			</main>

			<footer className={styles.footer}>
				<div className={styles.footerInner}>
					<span className={styles.footerBrand}>MetaLabs</span>
					<div className={styles.footerLinks}>
						<Link href='/login'>Войти</Link>
						<Link href='/register'>Регистрация</Link>
						<a href='#courses'>Курсы</a>
						<a href='#works'>Работы</a>
					</div>
				</div>
			</footer>
		</div>
	)
}
