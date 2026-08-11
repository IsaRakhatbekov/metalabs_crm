'use client'

/** Фото студента: показ (фото или инициалы) + загрузка/замена/удаление, если editable. */

import { useRef, useState } from 'react'
import { EditIcon, TrashIcon } from '@/shared/ui/icons'
import styles from './AvatarUpload.module.scss'

const MAX_FILE_SIZE = 2 * 1024 * 1024

function getInitials(fullName: string): string {
	return fullName
		.split(' ')
		.slice(0, 2)
		.map(part => part[0])
		.join('')
		.toUpperCase()
}

function readAsDataUrl(file: File): Promise<string> {
	return new Promise((resolve, reject) => {
		const reader = new FileReader()
		reader.onload = () => resolve(reader.result as string)
		reader.onerror = () => reject(reader.error)
		reader.readAsDataURL(file)
	})
}

type AvatarUploadProps = {
	avatarUrl: string | null
	fullName: string
	editable?: boolean
	size?: number
	onUpload: (dataUrl: string) => Promise<boolean>
	onRemove: () => Promise<boolean>
}

export function AvatarUpload({
	avatarUrl,
	fullName,
	editable = false,
	size = 64,
	onUpload,
	onRemove,
}: AvatarUploadProps) {
	const inputRef = useRef<HTMLInputElement>(null)
	const [isPending, setIsPending] = useState(false)
	const [error, setError] = useState<string | null>(null)

	const handleFileSelected = async (
		event: React.ChangeEvent<HTMLInputElement>,
	) => {
		const file = event.target.files?.[0]
		event.target.value = ''
		if (!file) return

		if (!file.type.startsWith('image/')) {
			setError('Нужен файл изображения')
			return
		}
		if (file.size > MAX_FILE_SIZE) {
			setError('Файл больше 2 МБ')
			return
		}

		setError(null)
		setIsPending(true)
		try {
			const dataUrl = await readAsDataUrl(file)
			const ok = await onUpload(dataUrl)
			if (!ok) setError('Не удалось сохранить фото')
		} catch {
			setError('Не удалось прочитать файл')
		} finally {
			setIsPending(false)
		}
	}

	const handleRemove = async () => {
		setError(null)
		setIsPending(true)
		try {
			const ok = await onRemove()
			if (!ok) setError('Не удалось удалить фото')
		} finally {
			setIsPending(false)
		}
	}

	return (
		<div className={styles.root}>
			<span
				className={styles.avatarWrap}
				style={{ width: size, height: size }}
			>
				{avatarUrl ? (
					<img src={avatarUrl} alt={fullName} className={styles.photo} />
				) : (
					<span
						className={styles.initials}
						aria-hidden
						style={{ fontSize: Math.round(size * 0.32) }}
					>
						{getInitials(fullName)}
					</span>
				)}

				{editable ? (
					<button
						type='button'
						className={styles.editButton}
						onClick={() => inputRef.current?.click()}
						disabled={isPending}
						aria-label='Изменить фото'
					>
						<EditIcon size={14} />
					</button>
				) : null}
			</span>

			{editable ? (
				<>
					<input
						ref={inputRef}
						type='file'
						accept='image/*'
						className={styles.fileInput}
						onChange={handleFileSelected}
					/>
					{avatarUrl ? (
						<button
							type='button'
							className={styles.removeButton}
							onClick={handleRemove}
							disabled={isPending}
						>
							<TrashIcon size={14} />
							Убрать фото
						</button>
					) : null}
				</>
			) : null}

			{error ? <p className={styles.error}>{error}</p> : null}
		</div>
	)
}
