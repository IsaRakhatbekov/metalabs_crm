'use client'

/** Профиль студента: просмотр/редактирование и прогресс по группе. */

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import {
	deleteStudentAction,
	updateStudentAction,
	type StudentFull,
	type StudentStatus,
} from '@/entities/student'
import { Button } from '@/shared/ui/Button'
import { DeleteButton } from '@/shared/ui/DeleteButton'
import { Input } from '@/shared/ui/Input'
import { Modal } from '@/shared/ui/Modal'
import { ProgressBar } from '@/shared/ui/ProgressBar'
import { Select } from '@/shared/ui/Select'
import styles from './page.module.scss'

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

type GroupOption = {
	id: string
	name: string
}

type StudentProfileProps = {
	student: StudentFull
	groups: GroupOption[]
	courseProgress: number
	attendancePercent: number
	/** Базовый путь группы, напр. /manager/groups. null — только название. */
	groupBasePath?: string | null
	/** Куда вести после удаления */
	studentsListPath?: string
}

function getInitials(fullName: string) {
	return fullName
		.split(' ')
		.slice(0, 2)
		.map(part => part[0])
		.join('')
		.toUpperCase()
}

export function StudentProfile({
	student,
	groups,
	courseProgress,
	attendancePercent,
	groupBasePath = '/manager/groups',
	studentsListPath = '/manager/students',
}: StudentProfileProps) {
	const router = useRouter()
	const [isPending, startTransition] = useTransition()
	const [isEditing, setIsEditing] = useState(false)
	const [isDeleteOpen, setIsDeleteOpen] = useState(false)
	const [fullName, setFullName] = useState(student.fullName)
	const [phone, setPhone] = useState(student.phone)
	const [gmail, setGmail] = useState(student.gmail)
	const [parentName, setParentName] = useState(student.parentContacts.name)
	const [parentPhone, setParentPhone] = useState(student.parentContacts.phone)
	const [groupId, setGroupId] = useState(student.groupId)
	const [status, setStatus] = useState<StudentStatus>(student.status)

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
			})

			if (!updated) {
				return
			}

			setIsEditing(false)
			router.refresh()
		})
	}

	const handleDelete = () => {
		startTransition(async () => {
			const deleted = await deleteStudentAction(student.id)

			if (!deleted) {
				return
			}

			setIsDeleteOpen(false)
			router.push(studentsListPath)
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
					</div>

					<div className={styles.card}>
						<h2 className={styles.cardTitle}>Контакты</h2>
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

					<div className={styles.card}>
						<h2 className={styles.cardTitle}>Родители</h2>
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

					<div className={styles.card}>
						<h2 className={styles.cardTitle}>Группа</h2>
						<Select
							label='Группа'
							value={groupId}
							options={groupOptions}
							onChange={setGroupId}
							disabled={isPending}
						/>
					</div>
				</form>
			</div>
		)
	}

	return (
		<div className={styles.profile}>
			<header className={styles.header}>
				<span className={styles.avatar} aria-hidden>
					{getInitials(student.fullName)}
				</span>
				<div className={styles.headerText}>
					<h1 className={styles.title}>{student.fullName}</h1>
					<p className={styles.status}>{statusLabel[student.status]}</p>
				</div>
			</header>

			<div className={styles.card}>
				<h2 className={styles.cardTitle}>Контакты</h2>
				<p>
					<span className={styles.label}>Телефон</span>
					{student.phone}
				</p>
				<p>
					<span className={styles.label}>Gmail</span>
					{student.gmail}
				</p>
				<p>
					<span className={styles.label}>Логин</span>
					{student.login}
				</p>
			</div>

			<div className={styles.card}>
				<h2 className={styles.cardTitle}>Родители</h2>
				<p>
					<span className={styles.label}>Имя</span>
					{student.parentContacts.name}
				</p>
				<p>
					<span className={styles.label}>Телефон</span>
					{student.parentContacts.phone}
				</p>
			</div>

			<div className={styles.card}>
				<h2 className={styles.cardTitle}>Группа</h2>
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
			</div>

			<div className={styles.card}>
				<h2 className={styles.cardTitle}>Прогресс</h2>
				<div className={styles.progressList}>
					<ProgressBar value={courseProgress} label='Прогресс курса' />
					<ProgressBar value={attendancePercent} label='Посещаемость' />
				</div>
			</div>

			<div className={styles.footerActions}>
				<Button
					variant='secondary'
					onClick={() => {
						resetForm()
						setIsEditing(true)
					}}
				>
					Редактировать
				</Button>
				<DeleteButton
					onClick={() => setIsDeleteOpen(true)}
					disabled={isPending}
				/>
			</div>

			<Modal
				open={isDeleteOpen}
				onClose={() => setIsDeleteOpen(false)}
				title='Удалить студента?'
			>
				<p className={styles.modalText}>
					Вы точно хотите удалить студента «{student.fullName}»? Это действие
					нельзя отменить.
				</p>
				<div className={styles.modalActions}>
					<Button
						variant='secondary'
						onClick={() => setIsDeleteOpen(false)}
						disabled={isPending}
					>
						Отмена
					</Button>
					<DeleteButton onClick={handleDelete} disabled={isPending}>
						{isPending ? 'Удаление…' : 'Удалить'}
					</DeleteButton>
				</div>
			</Modal>
		</div>
	)
}
