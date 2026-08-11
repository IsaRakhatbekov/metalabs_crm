'use client'

/**
 * Форма договора студента: фото документа (лицевая + обратная сторона) → распознавание
 * ИИ → проверка/правка → сохранение/отправка. Две стороны отдельно, потому что на
 * ID-картах КР серия/номер/дата выдачи/кем выдан/адрес обычно печатаются на обороте.
 */

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/shared/ui/Button'
import { DateField } from '@/shared/ui/DateField'
import { Input } from '@/shared/ui/Input'
import { Select } from '@/shared/ui/Select'
import { CameraIcon } from '@/shared/ui/icons'
import { extractPassportDataAction } from '../api/extractPassportDataAction'
import { saveContractAction } from '../api/saveContractAction'
import type { ContractFull } from '../model/types'
import styles from './ContractForm.module.scss'

const MAX_PHOTO_FILE_SIZE = 15 * 1024 * 1024
const MAX_PHOTO_DIMENSION = 1600
const PHOTO_JPEG_QUALITY = 0.85

const DOCUMENT_TYPE_OPTIONS = [
	{ value: 'Паспорт гражданина КР', label: 'Паспорт гражданина КР' },
	{ value: 'ID-карта', label: 'ID-карта' },
]

function readAsDataUrl(file: File): Promise<string> {
	return new Promise((resolve, reject) => {
		const reader = new FileReader()
		reader.onload = () => resolve(reader.result as string)
		reader.onerror = () => reject(reader.error)
		reader.readAsDataURL(file)
	})
}

function loadImage(dataUrl: string): Promise<HTMLImageElement> {
	return new Promise((resolve, reject) => {
		const image = new Image()
		image.onload = () => resolve(image)
		image.onerror = () => reject(new Error('image load failed'))
		image.src = dataUrl
	})
}

/**
 * Реальные фото с телефона — обычно несколько МБ каждое; два таких фото в одном
 * запросе на распознавание легко превышают лимит тела запроса и просто не нужны
 * ИИ в полном разрешении для чтения текста. Уменьшаем до разумного размера перед
 * отправкой — и надёжнее, и быстрее.
 */
async function readAndCompressImage(file: File): Promise<string> {
	const original = await readAsDataUrl(file)
	const image = await loadImage(original)

	const scale = Math.min(1, MAX_PHOTO_DIMENSION / Math.max(image.width, image.height))
	const width = Math.round(image.width * scale)
	const height = Math.round(image.height * scale)

	const canvas = document.createElement('canvas')
	canvas.width = width
	canvas.height = height
	const ctx = canvas.getContext('2d')
	if (!ctx) return original

	ctx.drawImage(image, 0, 0, width, height)
	return canvas.toDataURL('image/jpeg', PHOTO_JPEG_QUALITY)
}

type ContractFormProps = {
	contract: ContractFull | null
}

export function ContractForm({ contract }: ContractFormProps) {
	const router = useRouter()
	const frontInputRef = useRef<HTMLInputElement>(null)
	const backInputRef = useRef<HTMLInputElement>(null)

	const [frontPhotoUrl, setFrontPhotoUrl] = useState(contract?.documentFrontPhotoUrl ?? null)
	const [backPhotoUrl, setBackPhotoUrl] = useState(contract?.documentBackPhotoUrl ?? null)

	const [fullName, setFullName] = useState(contract?.fullName ?? '')
	const [birthDate, setBirthDate] = useState(contract?.birthDate ?? '')
	const [documentType, setDocumentType] = useState(
		contract?.documentType ?? DOCUMENT_TYPE_OPTIONS[0].value,
	)
	const [documentSeries, setDocumentSeries] = useState(contract?.documentSeries ?? '')
	const [documentNumber, setDocumentNumber] = useState(contract?.documentNumber ?? '')
	const [issueDate, setIssueDate] = useState(contract?.issueDate ?? '')
	const [issuedBy, setIssuedBy] = useState(contract?.issuedBy ?? '')
	const [address, setAddress] = useState(contract?.address ?? '')

	const [isRecognizing, setIsRecognizing] = useState(false)
	const [isSaving, setIsSaving] = useState(false)
	const [error, setError] = useState<string | null>(null)
	const [success, setSuccess] = useState<string | null>(null)

	const isSubmitted = contract?.status === 'submitted'

	const recognize = async (front: string, back: string | null) => {
		setError(null)
		setSuccess(null)
		setIsRecognizing(true)
		try {
			const result = await extractPassportDataAction({ front, back })
			if (!result.ok) {
				setError(result.error)
				return
			}

			setFullName(current => result.data.fullName || current)
			setBirthDate(current => result.data.birthDate ?? current)
			setDocumentSeries(current => result.data.documentSeries || current)
			setDocumentNumber(current => result.data.documentNumber || current)
			setIssueDate(current => result.data.issueDate ?? current)
			setIssuedBy(current => result.data.issuedBy || current)
			setAddress(current => result.data.address || current)
			setSuccess('Данные распознаны — проверьте и поправьте, если нужно')
		} catch {
			setError(
				'Не удалось отправить фото на распознавание — проверьте соединение и попробуйте снова',
			)
		} finally {
			setIsRecognizing(false)
		}
	}

	const handleFileSelected = (side: 'front' | 'back') =>
		async (event: React.ChangeEvent<HTMLInputElement>) => {
			const file = event.target.files?.[0]
			event.target.value = ''
			if (!file) return

			if (!file.type.startsWith('image/')) {
				setError('Нужен файл изображения')
				return
			}
			if (file.size > MAX_PHOTO_FILE_SIZE) {
				setError('Файл больше 15 МБ')
				return
			}

			let dataUrl: string
			try {
				dataUrl = await readAndCompressImage(file)
			} catch {
				setError('Не удалось прочитать файл')
				return
			}

			setError(null)
			const nextFront = side === 'front' ? dataUrl : frontPhotoUrl
			const nextBack = side === 'back' ? dataUrl : backPhotoUrl
			if (side === 'front') setFrontPhotoUrl(dataUrl)
			else setBackPhotoUrl(dataUrl)

			if (nextFront) await recognize(nextFront, nextBack)
		}

	const handleSave = (submit: boolean) => {
		setError(null)
		setSuccess(null)

		if (submit && !fullName.trim()) {
			setError('Укажите ФИО перед отправкой')
			return
		}

		setIsSaving(true)
		;(async () => {
			const result = await saveContractAction({
				documentFrontPhotoUrl: frontPhotoUrl,
				documentBackPhotoUrl: backPhotoUrl,
				fullName,
				birthDate: birthDate || null,
				documentType,
				documentSeries,
				documentNumber,
				issueDate: issueDate || null,
				issuedBy,
				address,
				submit,
			})

			setIsSaving(false)

			if (!result.ok) {
				setError(result.error)
				return
			}

			setSuccess(submit ? 'Договор отправлен менеджеру' : 'Черновик сохранён')
			router.refresh()
		})()
	}

	return (
		<div className={styles.root}>
			<section className={styles.section}>
				<h2 className={styles.sectionTitle}>Фото документа</h2>

				<div className={styles.photoRow}>
					<div className={styles.photoSlot}>
						<span className={styles.photoLabel}>Лицевая сторона</span>
						{frontPhotoUrl ? (
							<img src={frontPhotoUrl} alt='Лицевая сторона' className={styles.photoPreview} />
						) : (
							<div className={styles.photoPlaceholder} aria-hidden>
								<CameraIcon size={32} />
							</div>
						)}
						<input
							ref={frontInputRef}
							type='file'
							accept='image/*'
							capture='environment'
							className={styles.fileInput}
							onChange={handleFileSelected('front')}
						/>
						<Button
							type='button'
							variant='secondary'
							onClick={() => frontInputRef.current?.click()}
							disabled={isRecognizing || isSaving}
						>
							{frontPhotoUrl ? 'Пересъёмка' : 'Загрузить фото'}
						</Button>
					</div>

					<div className={styles.photoSlot}>
						<span className={styles.photoLabel}>Обратная сторона</span>
						{backPhotoUrl ? (
							<img src={backPhotoUrl} alt='Обратная сторона' className={styles.photoPreview} />
						) : (
							<div className={styles.photoPlaceholder} aria-hidden>
								<CameraIcon size={32} />
							</div>
						)}
						<input
							ref={backInputRef}
							type='file'
							accept='image/*'
							capture='environment'
							className={styles.fileInput}
							onChange={handleFileSelected('back')}
						/>
						<Button
							type='button'
							variant='secondary'
							onClick={() => backInputRef.current?.click()}
							disabled={isRecognizing || isSaving}
						>
							{backPhotoUrl ? 'Пересъёмка' : 'Загрузить фото'}
						</Button>
					</div>
				</div>

				{isRecognizing ? <p className={styles.hint}>Распознаём…</p> : null}
			</section>

			<section className={styles.section}>
				<h2 className={styles.sectionTitle}>Данные для договора</h2>
				<div className={styles.formRow}>
					<Input
						label='ФИО'
						value={fullName}
						onChange={event => setFullName(event.target.value)}
						disabled={isSaving}
					/>
					<DateField label='Дата рождения' value={birthDate} onChange={setBirthDate} />
				</div>
				<div className={styles.formRow}>
					<Select
						label='Тип документа'
						value={documentType}
						options={DOCUMENT_TYPE_OPTIONS}
						onChange={setDocumentType}
						disabled={isSaving}
					/>
				</div>
				<div className={styles.formRow}>
					<Input
						label='Серия'
						value={documentSeries}
						onChange={event => setDocumentSeries(event.target.value)}
						disabled={isSaving}
					/>
					<Input
						label='Номер'
						value={documentNumber}
						onChange={event => setDocumentNumber(event.target.value)}
						disabled={isSaving}
					/>
				</div>
				<div className={styles.formRow}>
					<DateField label='Дата выдачи' value={issueDate} onChange={setIssueDate} />
					<Input
						label='Кем выдан'
						value={issuedBy}
						onChange={event => setIssuedBy(event.target.value)}
						disabled={isSaving}
					/>
				</div>
				<Input
					label='Адрес проживания'
					value={address}
					onChange={event => setAddress(event.target.value)}
					disabled={isSaving}
				/>
			</section>

			{error ? <p className={styles.error}>{error}</p> : null}
			{success ? <p className={styles.success}>{success}</p> : null}

			<div className={styles.actions}>
				<Button
					type='button'
					variant='secondary'
					onClick={() => handleSave(false)}
					disabled={isSaving || isRecognizing}
				>
					Сохранить черновик
				</Button>
				<Button
					type='button'
					onClick={() => handleSave(true)}
					disabled={isSaving || isRecognizing}
				>
					{isSubmitted ? 'Отправить обновление' : 'Отправить менеджеру'}
				</Button>
			</div>
		</div>
	)
}
