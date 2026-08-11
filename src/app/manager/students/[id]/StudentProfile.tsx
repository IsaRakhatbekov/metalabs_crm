'use client'

/** Профиль студента: просмотр/редактирование и прогресс по группе. */

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState, useTransition, type ReactNode } from 'react'
import type { AttentionResolutionFull } from '@/entities/attention-resolution'
import type { ScoreCounts } from '@/entities/homework'
import type { AttendanceCounts, TopicToReview } from '@/entities/lesson'
import type { LeaveReasonFull } from '@/entities/leave-reason'
import {
	AttentionStatusPanel,
	AvatarUpload,
	expelStudentAction,
	updateStudentAction,
	type EnrollmentFormat,
	type StudentFull,
	type StudentStatus,
} from '@/entities/student'
import { buildWhatsAppHref } from '@/shared/lib/buildWhatsAppHref'
import { Button } from '@/shared/ui/Button'
import { DateField } from '@/shared/ui/DateField'
import { DeleteButton } from '@/shared/ui/DeleteButton'
import { IconLabel } from '@/shared/ui/IconLabel'
import { EmailIcon, PhoneIcon, WhatsAppIcon } from '@/shared/ui/icons'
import { Input } from '@/shared/ui/Input'
import { Modal } from '@/shared/ui/Modal'
import { Select } from '@/shared/ui/Select'
import { Textarea } from '@/shared/ui/Textarea'
import styles from './page.module.scss'

const NEW_REASON = '__new__'

const STATUS_OPTIONS = [
	{ value: 'active', label: 'Активен' },
	{ value: 'completed', label: 'Завершил курс' },
	{ value: 'expelled', label: 'Отчислен' },
] as const

const statusLabel: Record<StudentStatus, string> = {
	active: 'Активен',
	completed: 'Завершил курс',
	expelled: 'Отчислен',
}

const ENROLLMENT_FORMAT_OPTIONS = [
	{ value: 'offline', label: 'Оффлайн' },
	{ value: 'online', label: 'Онлайн' },
] as const

const enrollmentFormatLabel: Record<EnrollmentFormat, string> = {
	offline: 'Оффлайн',
	online: 'Онлайн',
}

type GroupOption = {
	id: string
	name: string
}

type StudentProfileProps = {
	student: StudentFull
	groups: GroupOption[]
	courseProgress: number
	attendancePercent: number
	examPercent: number
	/** Точные цифры для подписи под кольцами — если не переданы, кольцо покажет старую описательную подпись. */
	attendanceCounts?: AttendanceCounts
	examCounts?: ScoreCounts
	/** Прошло уроков / запланировано — для кольца «Прогресс курса». */
	courseProgressCounts?: { conducted: number; planned: number }
	/** Сколько ДЗ реально сдал студент / сколько назначено — кольцо «Домашние задания» показывает сдачу, а не баллы. */
	homeworkSubmittedCounts?: { submitted: number; total: number }
	/** Базовый путь группы, напр. /manager/groups. null — только название. */
	groupBasePath?: string | null
	/** Куда вести после удаления */
	studentsListPath?: string
	/** Только просмотр без редактирования/удаления */
	readOnly?: boolean
	/** Блок сразу после имени (напр. оплата у директора) */
	afterHero?: ReactNode
	/** Справочник причин ухода — для модалки удаления. Не нужен в readOnly-режиме. */
	leaveReasons?: LeaveReasonFull[]
	/** false — кнопка отчисления скрыта (менеджер с ограниченным доступом); не путать с readOnly. */
	canDelete?: boolean
	/** Сколько уроков пропущено подряд сейчас — для баннера и кнопки «отметить решённым». */
	consecutiveMissedLessons?: number
	/** Последняя отметка о решении проблемы с пропусками подряд, если была. */
	attentionResolution?: AttentionResolutionFull | null
	/** Темы пропущенных уроков — та же логика, что в «Рекомендуем повторить» у самого студента. */
	topicsToReview?: TopicToReview[]
	/** Префикс ссылки на урок (без id), напр. `/mentor/groups/<groupId>/lessons`. null/не передан — без ссылки, просто текст. */
	lessonBasePath?: string | null
}

function formatRatioHint(
	earned: number,
	total: number,
	unit: string,
	fallback: string,
): string {
	if (total === 0) return fallback
	return `${earned} из ${total} ${unit}`
}

function formatRuDate(value: string): string {
	const [year, month, day] = value.split('-')
	if (!year || !month || !day) return value
	return `${day}.${month}.${year}`
}

function RingStat({
	value,
	label,
	hint,
}: {
	value: number
	label: string
	hint?: string
}) {
	const pct = Math.max(0, Math.min(100, Math.round(value)))

	return (
		<article className={styles.ringCard}>
			<div
				className={styles.ring}
				style={{
					background: `conic-gradient(var(--color-primary) ${pct}%, var(--color-surface-muted) 0)`,
				}}
				aria-hidden
			>
				<span className={styles.ringInner}>{pct}%</span>
			</div>
			<p className={styles.ringLabel}>{label}</p>
			{hint ? <p className={styles.ringHint}>{hint}</p> : null}
		</article>
	)
}

function Field({ label, children }: { label: string; children: ReactNode }) {
	return (
		<div className={styles.field}>
			<span className={styles.fieldLabel}>{label}</span>
			<div className={styles.fieldValue}>{children}</div>
		</div>
	)
}

export function StudentProfile({
	student,
	groups,
	courseProgress,
	attendancePercent,
	examPercent,
	attendanceCounts,
	examCounts,
	courseProgressCounts,
	homeworkSubmittedCounts,
	groupBasePath = '/manager/groups',
	studentsListPath = '/manager/students',
	readOnly = false,
	afterHero,
	leaveReasons = [],
	canDelete = true,
	consecutiveMissedLessons = 0,
	attentionResolution = null,
	topicsToReview = [],
	lessonBasePath = null,
}: StudentProfileProps) {
	const router = useRouter()
	const [isPending, startTransition] = useTransition()
	const [isEditing, setIsEditing] = useState(false)
	const [isDeleteOpen, setIsDeleteOpen] = useState(false)
	const [deleteReasonId, setDeleteReasonId] = useState('')
	const [newReasonLabel, setNewReasonLabel] = useState('')
	const [deleteComment, setDeleteComment] = useState('')
	const [deleteError, setDeleteError] = useState('')
	const isNewReason = deleteReasonId === NEW_REASON
	const [flashNewReason, setFlashNewReason] = useState(false)
	const newReasonRef = useRef<HTMLDivElement>(null)
	const [fullName, setFullName] = useState(student.fullName)
	const [phone, setPhone] = useState(student.phone)
	const [gmail, setGmail] = useState(student.gmail)
	const [parentName, setParentName] = useState(student.parentContacts.name)
	const [parentPhone, setParentPhone] = useState(student.parentContacts.phone)
	const [groupId, setGroupId] = useState(student.groupId)
	const [status, setStatus] = useState<StudentStatus>(student.status)
	const [enrollmentFormat, setEnrollmentFormat] = useState<EnrollmentFormat>(
		student.enrollmentFormat,
	)
	const [birthDate, setBirthDate] = useState(student.birthDate ?? '')

	const reasonOptions = useMemo(
		() => [
			...leaveReasons.map(reason => ({ value: reason.id, label: reason.label })),
			{ value: NEW_REASON, label: 'Создать новую причину' },
		],
		[leaveReasons],
	)

	useEffect(() => {
		if (!isNewReason) return

		const frame = window.requestAnimationFrame(() => {
			newReasonRef.current?.scrollIntoView({
				behavior: 'smooth',
				block: 'nearest',
			})
			newReasonRef.current?.querySelector('input')?.focus()
		})
		const timer = window.setTimeout(() => setFlashNewReason(false), 2000)

		return () => {
			window.cancelAnimationFrame(frame)
			window.clearTimeout(timer)
		}
	}, [isNewReason])

	const groupName =
		groups.find(group => group.id === student.groupId)?.name ?? student.groupId

	const groupOptions = groups.map(group => ({
		value: group.id,
		label: group.name,
	}))

	const resetForm = () => {
		setFullName(student.fullName)
		setPhone(student.phone)
		setGmail(student.gmail)
		setParentName(student.parentContacts.name)
		setParentPhone(student.parentContacts.phone)
		setGroupId(student.groupId)
		setStatus(student.status)
		setEnrollmentFormat(student.enrollmentFormat)
		setBirthDate(student.birthDate ?? '')
	}

	const handleCancel = () => {
		resetForm()
		setIsEditing(false)
	}

	const handleSave = () => {
		startTransition(async () => {
			const updated = await updateStudentAction(student.id, {
				fullName,
				phone,
				gmail,
				parentContacts: {
					name: parentName,
					phone: parentPhone,
				},
				groupId,
				status,
				enrollmentFormat,
				birthDate: birthDate || null,
			})

			if (!updated) {
				return
			}

			setIsEditing(false)
			router.refresh()
		})
	}

	const handleAvatarUpload = async (dataUrl: string) => {
		const updated = await updateStudentAction(student.id, {
			avatarUrl: dataUrl,
		})
		if (updated) router.refresh()
		return Boolean(updated)
	}

	const handleAvatarRemove = async () => {
		const updated = await updateStudentAction(student.id, { avatarUrl: null })
		if (updated) router.refresh()
		return Boolean(updated)
	}

	const closeDeleteModal = () => {
		setIsDeleteOpen(false)
		setDeleteReasonId('')
		setNewReasonLabel('')
		setDeleteComment('')
		setDeleteError('')
	}

	const handleDelete = () => {
		if (!deleteReasonId) {
			setDeleteError('Выберите причину')
			return
		}
		if (isNewReason && !newReasonLabel.trim()) {
			setDeleteError('Укажите новую причину')
			return
		}

		setDeleteError('')
		startTransition(async () => {
			const result = await expelStudentAction(student.id, {
				reasonId: deleteReasonId,
				newReasonLabel: isNewReason ? newReasonLabel : undefined,
				comment: deleteComment,
			})

			if (!result.ok) {
				setDeleteError(result.error)
				return
			}

			/*
			 * Отчисление мягкое — студент никуда не делся, страница профиля
			 * продолжит открываться (просто со статусом «Отчислен»). Всё равно
			 * уводим на список с тостом — так подтверждение действия заметнее.
			 */
			router.push(
				`${studentsListPath}?expelledStudent=${encodeURIComponent(student.fullName)}`,
			)
			router.refresh()
		})
	}

	if (isEditing) {
		return (
			<div className={styles.profile}>
				<header className={styles.headerRow}>
					<h1 className={styles.title}>Редактирование</h1>
					<div className={styles.actions}>
						<Button
							variant='secondary'
							onClick={handleCancel}
							disabled={isPending}
						>
							Отмена
						</Button>
						<Button onClick={handleSave} disabled={isPending}>
							{isPending ? 'Сохранение…' : 'Сохранить'}
						</Button>
					</div>
				</header>

				<form
					className={styles.form}
					onSubmit={event => {
						event.preventDefault()
						handleSave()
					}}
				>
					<div className={styles.card}>
						<h2 className={styles.cardTitle}>Основное</h2>
						<div className={styles.formGrid}>
							<Input
								label='ФИО'
								value={fullName}
								onChange={event => setFullName(event.target.value)}
								disabled={isPending}
							/>
							<Select
								label='Статус'
								value={status}
								options={[...STATUS_OPTIONS]}
								onChange={value => setStatus(value as StudentStatus)}
								disabled={isPending}
							/>
							<Input
								label='Логин'
								value={student.login}
								disabled
								hint='Логин нельзя изменить'
							/>
							<Select
								label='Группа'
								value={groupId}
								options={groupOptions}
								onChange={setGroupId}
								disabled={isPending}
							/>
							<Select
								label='Формат обучения'
								value={enrollmentFormat}
								options={[...ENROLLMENT_FORMAT_OPTIONS]}
								onChange={value =>
									setEnrollmentFormat(value as EnrollmentFormat)
								}
								disabled={isPending}
							/>
							<DateField
								label='Дата рождения'
								value={birthDate}
								onChange={setBirthDate}
								placeholder='Не указана'
							/>
						</div>
					</div>

					<div className={styles.card}>
						<h2 className={styles.cardTitle}>Контакты</h2>
						<div className={styles.formGrid}>
							<Input
								label='Телефон'
								value={phone}
								onChange={event => setPhone(event.target.value)}
								disabled={isPending}
							/>
							<Input
								label='Gmail'
								type='email'
								value={gmail}
								onChange={event => setGmail(event.target.value)}
								disabled={isPending}
							/>
						</div>
					</div>

					<div className={styles.card}>
						<h2 className={styles.cardTitle}>Родители</h2>
						<div className={styles.formGrid}>
							<Input
								label='Имя'
								value={parentName}
								onChange={event => setParentName(event.target.value)}
								disabled={isPending}
							/>
							<Input
								label='Телефон'
								value={parentPhone}
								onChange={event => setParentPhone(event.target.value)}
								disabled={isPending}
							/>
						</div>
					</div>
				</form>
			</div>
		)
	}

	return (
		<div className={styles.profile}>
			<header className={styles.heroCard}>
				<div className={styles.header}>
					<AvatarUpload
						avatarUrl={student.avatarUrl}
						fullName={student.fullName}
						editable={!readOnly}
						size={64}
						onUpload={handleAvatarUpload}
						onRemove={handleAvatarRemove}
					/>
					<div className={styles.headerText}>
						<p className={styles.eyebrow}>Профиль студента</p>
						<h1 className={styles.title}>{student.fullName}</h1>
						<p className={styles.status}>{statusLabel[student.status]}</p>
					</div>
				</div>
				{readOnly ? null : (
					<div className={styles.actions}>
						<Button
							variant='secondary'
							onClick={() => {
								resetForm()
								setIsEditing(true)
							}}
						>
							Редактировать
						</Button>
						{canDelete ? (
							<DeleteButton
								onClick={() => setIsDeleteOpen(true)}
								disabled={isPending}
							>
								Отчислить
							</DeleteButton>
						) : null}
					</div>
				)}
			</header>

			<AttentionStatusPanel
				studentId={student.id}
				consecutiveMissedLessons={consecutiveMissedLessons}
				resolution={attentionResolution}
			/>

			{afterHero}

			<div className={styles.layout}>
				<div className={styles.mainCol}>
					<article className={styles.card}>
						<h2 className={styles.cardTitle}>Контакты</h2>
						<div className={styles.fieldsGrid}>
							<Field label='Телефон'>
								<div className={styles.phoneRow}>
									<IconLabel icon={<PhoneIcon size={18} />}>
										{student.phone}
									</IconLabel>
									{student.phone ? (
										<a
											href={buildWhatsAppHref(
												student.phone,
												`Здравствуйте, ${student.fullName}!`,
											)}
											target='_blank'
											rel='noopener noreferrer'
											className={styles.whatsappButton}
											title='Написать в WhatsApp'
										>
											<WhatsAppIcon size={16} />
										</a>
									) : null}
								</div>
							</Field>
							<Field label='Gmail'>
								<IconLabel icon={<EmailIcon size={18} />}>
									{student.gmail}
								</IconLabel>
							</Field>
							<Field label='Логин'>{student.login}</Field>
							<Field label='Группа'>
								{groupBasePath ? (
									<Link
										href={`${groupBasePath}/${student.groupId}`}
										className={styles.groupLink}
									>
										{groupName}
									</Link>
								) : (
									<span className={styles.groupLink}>{groupName}</span>
								)}
							</Field>
							<Field label='Формат обучения'>
								{enrollmentFormatLabel[student.enrollmentFormat]}
							</Field>
							<Field label='Дата рождения'>
								{student.birthDate ? formatRuDate(student.birthDate) : '—'}
							</Field>
						</div>
					</article>

					<article className={styles.card}>
						<h2 className={styles.cardTitle}>Родители</h2>
						<div className={styles.fieldsGrid}>
							<Field label='Имя'>{student.parentContacts.name}</Field>
							<Field label='Телефон'>
								<IconLabel icon={<PhoneIcon size={18} />}>
									{student.parentContacts.phone}
								</IconLabel>
							</Field>
						</div>
					</article>
				</div>

				<aside className={styles.sideCol}>
					<article className={styles.card}>
						<h2 className={styles.cardTitle}>Прогресс</h2>
						<div className={styles.ringsRow}>
							<RingStat
								value={courseProgress}
								label='Прогресс курса'
								hint={
									courseProgressCounts
										? formatRatioHint(
												courseProgressCounts.conducted,
												courseProgressCounts.planned,
												'уроков',
												'по пройденным урокам',
											)
										: 'по пройденным урокам'
								}
							/>
							<RingStat
								value={attendancePercent}
								label='Посещаемость'
								hint={
									attendanceCounts
										? formatRatioHint(
												attendanceCounts.present,
												attendanceCounts.total,
												'уроков',
												'по занятиям группы',
											)
										: 'по занятиям группы'
								}
							/>
							<RingStat
								value={
									homeworkSubmittedCounts && homeworkSubmittedCounts.total > 0
										? Math.round(
												(homeworkSubmittedCounts.submitted /
													homeworkSubmittedCounts.total) *
													100,
											)
										: 0
								}
								label='Домашние задания'
								hint={
									homeworkSubmittedCounts && homeworkSubmittedCounts.total > 0
										? `сдано ${homeworkSubmittedCounts.submitted} из ${homeworkSubmittedCounts.total}`
										: 'сдано ДЗ'
								}
							/>
							<RingStat
								value={examPercent}
								label='Экзамены'
								hint={
									examCounts
										? formatRatioHint(
												examCounts.earned,
												examCounts.max,
												'баллов',
												'средний балл по экзаменам',
											)
										: 'средний балл по экзаменам'
								}
							/>
						</div>
					</article>
				</aside>
			</div>

			<article className={styles.card}>
				<div className={styles.cardHeadRow}>
					<h2 className={styles.cardTitle}>Рекомендуем повторить</h2>
					<span className={styles.reviewCount}>{topicsToReview.length}</span>
				</div>
				{topicsToReview.length === 0 ? (
					<p className={styles.reviewEmpty}>Пропусков нет — повторять пока нечего</p>
				) : (
					<ul className={styles.reviewList}>
						{topicsToReview.map(item =>
							lessonBasePath ? (
								<li key={item.lessonId}>
									<Link
										href={`${lessonBasePath}/${item.lessonId}`}
										className={styles.reviewItem}
									>
										<span className={styles.reviewTopic}>{item.topic}</span>
										<span className={styles.reviewDate}>
											пропущено {formatRuDate(item.date)}
										</span>
									</Link>
								</li>
							) : (
								<li key={item.lessonId} className={styles.reviewItemStatic}>
									<span className={styles.reviewTopic}>{item.topic}</span>
									<span className={styles.reviewDate}>
										пропущено {formatRuDate(item.date)}
									</span>
								</li>
							),
						)}
					</ul>
				)}
			</article>

			<Modal open={isDeleteOpen} onClose={closeDeleteModal} title='Отчислить студента?'>
				<p className={styles.modalText}>
					Вы точно хотите отчислить студента «{student.fullName}»? Статус
					сменится на «Отчислен», история (оплаты, посещаемость, ДЗ) сохранится.
				</p>

				<h3 className={styles.modalSubtitle}>
					Укажите причину отчисления
				</h3>
				<Select
					options={reasonOptions}
					value={deleteReasonId}
					onChange={value => {
						setDeleteReasonId(value)
						if (value === NEW_REASON) {
							setFlashNewReason(true)
						} else {
							setNewReasonLabel('')
						}
					}}
					disabled={isPending}
					placeholder='Выберите причину'
				/>
				{isNewReason ? (
					<div
						ref={newReasonRef}
						className={[
							styles.newReasonField,
							flashNewReason ? styles.newReasonFlash : '',
						]
							.filter(Boolean)
							.join(' ')}
					>
						<Input
							label='Новая причина'
							value={newReasonLabel}
							onChange={event => setNewReasonLabel(event.target.value)}
							disabled={isPending}
						/>
					</div>
				) : null}
				<Textarea
					label='Комментарий (необязательно)'
					value={deleteComment}
					onChange={event => setDeleteComment(event.target.value)}
					disabled={isPending}
					rows={3}
				/>

				{deleteError ? <p className={styles.modalError}>{deleteError}</p> : null}

				<div className={styles.modalActions}>
					<Button variant='secondary' onClick={closeDeleteModal} disabled={isPending}>
						Отмена
					</Button>
					<DeleteButton onClick={handleDelete} disabled={isPending}>
						{isPending ? 'Отчисление…' : 'Отчислить'}
					</DeleteButton>
				</div>
			</Modal>
		</div>
	)
}
