/** Урок группы: как у студента — запись, материалы, описание ДЗ. */

import { notFound } from 'next/navigation'
import { getGroupById } from '@/entities/group'
import { getHomeworkByLessonId } from '@/entities/homework'
import {
	getLessonById,
	type LessonMaterial,
} from '@/entities/lesson'
import { getStudents } from '@/entities/student'
import { getCurrentUser } from '@/features/auth'
import { BackLink } from '@/shared/ui/BackLink'
import { DeadlineIcon } from '@/shared/ui/icons'
import { HomeworkSubmissionsPanel } from './HomeworkSubmissionsPanel'
import styles from './page.module.scss'

type SupportLessonPageProps = {
	params: Promise<{ id: string; lessonId: string }>
}

function formatRuDate(value: string): string {
	const [year, month, day] = value.split('-')
	if (!year || !month || !day) return value
	return `${day}.${month}.${year}`
}

function toYoutubeEmbedUrl(url: string): string | null {
	try {
		const parsed = new URL(url)
		const host = parsed.hostname.replace(/^www\./, '')

		if (host === 'youtu.be') {
			const id = parsed.pathname.slice(1)
			return id ? `https://www.youtube.com/embed/${id}` : null
		}

		if (host === 'youtube.com' || host === 'm.youtube.com') {
			const id = parsed.searchParams.get('v')
			return id ? `https://www.youtube.com/embed/${id}` : null
		}
	} catch {
		return null
	}

	return null
}

function isFileMaterial(material: LessonMaterial): boolean {
	return material.type === 'zip' || material.type === 'photo'
}

function isLinkMaterial(material: LessonMaterial): boolean {
	return material.type === 'link'
}

export default async function SupportLessonPage({
	params,
}: SupportLessonPageProps) {
	const { id: groupId, lessonId } = await params
	const user = await getCurrentUser()
	const group = await getGroupById(groupId)

	if (!group || !user?.profileId || group.support.id !== user.profileId) {
		notFound()
	}

	const lesson = await getLessonById(lessonId)

	if (!lesson || lesson.groupId !== group.id) {
		notFound()
	}

	const [homework, students] = await Promise.all([
		getHomeworkByLessonId(lesson.id),
		getStudents(group.id),
	])
	const dueAt = homework?.dueAt ?? null
	const embedUrl = lesson.recording
		? toYoutubeEmbedUrl(lesson.recording.url)
		: null
	const fileMaterials = lesson.materials.filter(isFileMaterial)
	const linkMaterials = lesson.materials.filter(isLinkMaterial)

	const studentNameById = new Map(
		students.map(student => [student.id, student.fullName]),
	)

	const submittedItems =
		homework?.submissions
			.filter(
				submission =>
					submission.status !== 'not_submitted' && Boolean(submission.code),
			)
			.map(submission => ({
				studentId: submission.studentId,
				studentName:
					studentNameById.get(submission.studentId) ?? submission.studentId,
				code: submission.code ?? { html: '', css: '', js: '' },
				status: submission.status,
				score: submission.score,
				feedback: submission.feedback,
			})) ?? []

	const submittedIds = new Set(submittedItems.map(item => item.studentId))

	const assignedStudentIds = homework?.assignedStudentIds ?? null
	const assignedStudents =
		assignedStudentIds === null
			? students
			: students.filter(student => assignedStudentIds.includes(student.id))

	const notSubmittedStudents = assignedStudents.filter(
		student => !submittedIds.has(student.id),
	)

	return (
		<div className={styles.page}>
			<BackLink href={`/support/groups/${group.id}`}>К группе</BackLink>

			<header className={styles.header}>
				<h1 className={styles.title}>{lesson.topic}</h1>
				{dueAt ? (
					<p className={styles.deadline}>
						<span className={styles.deadlineLabel}>
							<DeadlineIcon size={13} />
							Дедлайн до
						</span>
						<span className={styles.deadlineValue}>{formatRuDate(dueAt)}</span>
					</p>
				) : (
					<p className={styles.deadlineMuted}>
						<DeadlineIcon size={14} />
						Дедлайн не назначен
					</p>
				)}
			</header>

			<section className={styles.mediaRow} aria-label='Запись и материалы'>
				<div className={styles.playerCol}>
					{lesson.recording && embedUrl ? (
						<div className={styles.videoWrap}>
							<iframe
								className={styles.video}
								src={embedUrl}
								title={`Запись: ${lesson.topic}`}
								allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture'
								allowFullScreen
							/>
						</div>
					) : lesson.recording ? (
						<a
							href={lesson.recording.url}
							target='_blank'
							rel='noopener noreferrer'
							className={styles.recordingLink}
						>
							Открыть запись на YouTube →
						</a>
					) : (
						<div className={styles.playerEmpty}>Запись ещё не загружена</div>
					)}
				</div>

				<aside className={styles.sideCol}>
					<div className={styles.materialsCol}>
						<h2 className={styles.blockTitle}>
							Дополнительные материалы с урока
						</h2>
						{fileMaterials.length > 0 ? (
							<ul className={styles.fileList}>
								{fileMaterials.map(material => (
									<li key={material.id}>
										<a
											href={material.url}
											className={styles.fileItem}
											download={
												material.type === 'zip' ? material.name : undefined
											}
											target='_blank'
											rel='noopener noreferrer'
										>
											<span className={styles.fileBadge}>
												{material.type === 'zip' ? 'ZIP' : 'Фото'}
											</span>
											<span className={styles.fileName}>{material.name}</span>
											<span className={styles.fileAction}>Скачать</span>
										</a>
									</li>
								))}
							</ul>
						) : (
							<p className={styles.emptyText}>Файлов пока нет</p>
						)}
					</div>

					<div className={styles.materialsCol}>
						<h2 className={styles.blockTitle}>Доп. ссылки</h2>
						{linkMaterials.length > 0 ? (
							<ul className={styles.linkList}>
								{linkMaterials.map(material => (
									<li key={material.id}>
										<a
											href={material.url}
											target='_blank'
											rel='noopener noreferrer'
											className={styles.linkItem}
										>
											{material.name}
										</a>
									</li>
								))}
							</ul>
						) : (
							<p className={styles.emptyText}>Ссылок пока нет</p>
						)}
					</div>
				</aside>
			</section>

			<hr className={styles.divider} />

			<section className={styles.homework} aria-label='Домашнее задание'>
				<h2 className={styles.homeworkTitle}>Домашнее задание</h2>

				{homework ? (
					<>
						<p className={styles.description}>{homework.description}</p>

						{homework.images.length > 0 ? (
							<ul className={styles.homeworkImages}>
								{homework.images.map(image => (
									<li key={image.id}>
										<a
											href={image.url}
											target='_blank'
											rel='noopener noreferrer'
											className={styles.homeworkImageLink}
										>
											{/* eslint-disable-next-line @next/next/no-img-element */}
											<img
												src={image.url}
												alt={image.name}
												className={styles.homeworkImage}
											/>
											<span>{image.name}</span>
										</a>
									</li>
								))}
							</ul>
						) : null}

						<hr className={styles.divider} />

						<div className={styles.submissionsBlock}>
							<HomeworkSubmissionsPanel
								homeworkId={homework.id}
								maxScore={homework.maxScore}
								items={submittedItems}
								supportId={user.profileId}
								notSubmittedStudents={notSubmittedStudents.map(student => ({
									id: student.id,
									fullName: student.fullName,
								}))}
							/>
						</div>
					</>
				) : (
					<p className={styles.emptyText}>
						К этому уроку пока не привязано домашнее задание
					</p>
				)}
			</section>
		</div>
	)
}
