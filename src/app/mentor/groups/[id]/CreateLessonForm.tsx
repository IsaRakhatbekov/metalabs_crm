/** Каркас создания урока — тот же layout, что у студента, но поля для ввода. */

'use client'

import { useRef, useState, useTransition } from 'react'
import { createHomeworkAction } from '@/entities/homework'
import {
	createLessonAction,
	type LessonFull,
	type LessonMaterial,
	type LessonMaterialType,
} from '@/entities/lesson'
import { Button } from '@/shared/ui/Button'
import { DateField } from '@/shared/ui/DateField'
import { PlusIcon } from '@/shared/ui/icons'
import { Input } from '@/shared/ui/Input'
import { Textarea } from '@/shared/ui/Textarea'
import styles from './page.module.scss'

type FileDraft = {
	key: string
	name: string
	type: Extract<LessonMaterialType, 'zip' | 'photo'>
	/** object URL или data URL для мока */
	url: string
	previewUrl?: string
}

type LinkDraft = {
	key: string
	name: string
	url: string
}

type CreateLessonFormProps = {
	groupId: string
	defaultTimeStart: string
	defaultTimeEnd: string
	onCancel: () => void
	onCreated: (lesson: LessonFull) => void
}

function todayValue(): string {
	const now = new Date()
	const y = now.getFullYear()
	const m = String(now.getMonth() + 1).padStart(2, '0')
	const d = String(now.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

function buildRecording(url: string, date: string) {
	const trimmed = url.trim()
	if (!trimmed) return null
	return {
		url: trimmed,
		uploadedAt: date,
		updatedAt: date,
	}
}

function buildMaterials(
	files: FileDraft[],
	links: LinkDraft[],
): LessonMaterial[] {
	const fromFiles = files
		.filter(item => item.name.trim() && item.url)
		.map((item, index) => ({
			id: `material-file-${Date.now()}-${index}`,
			name: item.name.trim(),
			type: item.type,
			url: item.url,
		}))

	const fromLinks = links
		.filter(item => item.name.trim() && item.url.trim())
		.map((item, index) => ({
			id: `material-link-${Date.now()}-${index}`,
			name: item.name.trim(),
			type: 'link' as const,
			url: item.url.trim(),
		}))

	return [...fromFiles, ...fromLinks]
}

function detectFileType(file: File): Extract<LessonMaterialType, 'zip' | 'photo'> {
	if (file.type.startsWith('image/')) return 'photo'
	return 'zip'
}

export function CreateLessonForm({
	groupId,
	defaultTimeStart,
	defaultTimeEnd,
	onCancel,
	onCreated,
}: CreateLessonFormProps) {
	const [isPending, startTransition] = useTransition()
	const [error, setError] = useState('')
	const zipInputRef = useRef<HTMLInputElement>(null)
	const photoInputRef = useRef<HTMLInputElement>(null)

	const [topic, setTopic] = useState('')
	const [recordingUrl, setRecordingUrl] = useState('')
	const [files, setFiles] = useState<FileDraft[]>([])
	const [links, setLinks] = useState<LinkDraft[]>([])
	const [homeworkDescription, setHomeworkDescription] = useState('')
	const [homeworkDueAt, setHomeworkDueAt] = useState('')

	const addLink = () => {
		setLinks(prev => [
			...prev,
			{
				key: `l-${Date.now()}-${prev.length}`,
				name: '',
				url: '',
			},
		])
	}

	const updateLink = (
		key: string,
		patch: Partial<Omit<LinkDraft, 'key'>>,
	) => {
		setLinks(prev =>
			prev.map(item => (item.key === key ? { ...item, ...patch } : item)),
		)
	}

	const handleFilesSelected = (
		list: FileList | null,
		forcedType?: Extract<LessonMaterialType, 'zip' | 'photo'>,
	) => {
		if (!list || list.length === 0) return

		const next: FileDraft[] = Array.from(list).map((file, index) => {
			const type = forcedType ?? detectFileType(file)
			const objectUrl = URL.createObjectURL(file)

			return {
				key: `f-${Date.now()}-${index}-${file.name}`,
				name: file.name,
				type,
				url: objectUrl,
				previewUrl: type === 'photo' ? objectUrl : undefined,
			}
		})

		setFiles(prev => [...prev, ...next])
	}

	const removeFile = (key: string) => {
		setFiles(prev => {
			const target = prev.find(item => item.key === key)
			if (target?.url.startsWith('blob:')) {
				URL.revokeObjectURL(target.url)
			}
			return prev.filter(item => item.key !== key)
		})
	}

	const handleCreate = () => {
		setError('')

		if (!topic.trim()) {
			setError('Укажите тему урока')
			return
		}

		const lessonDate = todayValue()

		startTransition(async () => {
			try {
				const created = await createLessonAction({
					groupId,
					date: lessonDate,
					timeStart: defaultTimeStart,
					timeEnd: defaultTimeEnd,
					topic: topic.trim(),
					recording: buildRecording(recordingUrl, lessonDate),
					materials: buildMaterials(files, links),
					attendance: [],
				})

				const hwText = homeworkDescription.trim()
				if (hwText || homeworkDueAt) {
					await createHomeworkAction({
						groupId,
						lessonId: created.id,
						title: topic.trim(),
						description:
							hwText || `Домашнее задание по теме «${topic.trim()}».`,
						images: [],
						assignedStudentIds: null,
						dueAt: homeworkDueAt || lessonDate,
						type: 'regular',
						maxScore: 100,
					})
				}

				onCreated(created)
			} catch {
				setError('Не удалось создать урок')
			}
		})
	}

	return (
		<div className={styles.createLesson}>
			<header className={styles.createHeader}>
				<label className={styles.topicField}>
					<span className={styles.srOnly}>Тема урока</span>
					<input
						className={styles.topicInput}
						value={topic}
						onChange={event => setTopic(event.target.value)}
						placeholder='Название урока…'
					/>
				</label>
				<div className={styles.deadlineField}>
					<DateField
						label='Дедлайн ДЗ'
						value={homeworkDueAt}
						onChange={setHomeworkDueAt}
					/>
				</div>
			</header>

			<section className={styles.mediaRow} aria-label='Запись и материалы'>
				<div className={styles.playerCol}>
					<div className={styles.playerPlaceholder}>
						<div className={styles.playerPlaceholderInner}>
							<p className={styles.playerPlaceholderTitle}>Запись урока</p>
							<p className={styles.playerPlaceholderHint}>
								Вставьте ссылку на YouTube — здесь будет плеер для студентов
							</p>
							<Input
								label='Ссылка YouTube'
								value={recordingUrl}
								onChange={event => setRecordingUrl(event.target.value)}
								placeholder='https://www.youtube.com/watch?v=…'
							/>
						</div>
					</div>
				</div>

				<aside className={styles.sideCol}>
					<div className={styles.materialsCol}>
						<div className={styles.blockHead}>
							<h2 className={styles.blockTitle}>
								Дополнительные материалы с урока
							</h2>
							<div className={styles.blockHeadActions}>
								<Button
									variant='secondary'
									onClick={() => zipInputRef.current?.click()}
								>
									ZIP / файл
								</Button>
								<Button
									variant='secondary'
									onClick={() => photoInputRef.current?.click()}
								>
									Фото
								</Button>
							</div>
						</div>

						<input
							ref={zipInputRef}
							type='file'
							className={styles.srOnly}
							accept='.zip,application/zip,application/x-zip-compressed,*/*'
							multiple
							onChange={event => {
								handleFilesSelected(event.target.files, 'zip')
								event.target.value = ''
							}}
						/>
						<input
							ref={photoInputRef}
							type='file'
							className={styles.srOnly}
							accept='image/*'
							multiple
							onChange={event => {
								handleFilesSelected(event.target.files, 'photo')
								event.target.value = ''
							}}
						/>

						{files.length === 0 ? (
							<button
								type='button'
								className={styles.uploadZone}
								onClick={() => zipInputRef.current?.click()}
							>
								<span className={styles.uploadZoneTitle}>
									Загрузить с компьютера
								</span>
								<span className={styles.uploadZoneHint}>
									ZIP и другие файлы — выбираете с диска. Фото — отдельной
									кнопкой (превью без URL)
								</span>
							</button>
						) : (
							<ul className={styles.draftList}>
								{files.map(item => (
									<li key={item.key} className={styles.draftCard}>
										<div className={styles.draftCardTop}>
											<span className={styles.fileBadge}>
												{item.type === 'photo' ? 'Фото' : 'ZIP'}
											</span>
											<button
												type='button'
												className={styles.draftRemove}
												onClick={() => removeFile(item.key)}
											>
												Удалить
											</button>
										</div>

										{item.type === 'photo' && item.previewUrl ? (
											// eslint-disable-next-line @next/next/no-img-element
											<img
												src={item.previewUrl}
												alt={item.name}
												className={styles.photoPreview}
											/>
										) : null}

										<p className={styles.fileNameLine}>{item.name}</p>
									</li>
								))}
							</ul>
						)}
					</div>

					<div className={styles.materialsCol}>
						<div className={styles.blockHead}>
							<h2 className={styles.blockTitle}>Доп. ссылки</h2>
							<Button variant='secondary' onClick={addLink}>
								Добавить ссылку
							</Button>
						</div>

						{links.length === 0 ? (
							<button
								type='button'
								className={styles.uploadZone}
								onClick={addLink}
							>
								<span className={styles.uploadZoneTitle}>Ссылка</span>
								<span className={styles.uploadZoneHint}>
									Презентация, Notion, чек-лист — название и URL
								</span>
							</button>
						) : (
							<ul className={styles.draftList}>
								{links.map(item => (
									<li key={item.key} className={styles.draftCard}>
										<div className={styles.draftCardTop}>
											<span className={styles.fileBadge}>URL</span>
											<button
												type='button'
												className={styles.draftRemove}
												onClick={() =>
													setLinks(prev =>
														prev.filter(link => link.key !== item.key),
													)
												}
											>
												Удалить
											</button>
										</div>
										<div className={styles.draftFields}>
											<Input
												label='Название'
												value={item.name}
												onChange={event =>
													updateLink(item.key, { name: event.target.value })
												}
												placeholder='Презентация урока'
											/>
											<Input
												label='URL'
												value={item.url}
												onChange={event =>
													updateLink(item.key, { url: event.target.value })
												}
												placeholder='https://…'
											/>
										</div>
									</li>
								))}
							</ul>
						)}
					</div>
				</aside>
			</section>

			<hr className={styles.divider} />

			<section className={styles.homework} aria-label='Домашнее задание'>
				<h2 className={styles.homeworkTitle}>Домашнее задание</h2>
				<Textarea
					label='Описание'
					value={homeworkDescription}
					onChange={event => setHomeworkDescription(event.target.value)}
					placeholder='Опишите задание для студентов…'
					rows={4}
				/>
			</section>

			{error ? <p className={styles.formError}>{error}</p> : null}

			<div className={styles.formActions}>
				<Button variant='secondary' onClick={onCancel} disabled={isPending}>
					Отмена
				</Button>
				<Button onClick={handleCreate} disabled={isPending}>
					{isPending ? (
						'Сохранение…'
					) : (
						<>
							Создать урок
							<PlusIcon size={16} />
						</>
					)}
				</Button>
			</div>
		</div>
	)
}
