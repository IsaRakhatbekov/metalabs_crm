'use client'

/** «Я на месте» — ментор/саппорт сам отмечает приход на конкретный урок (фото + время). */

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createCheckInAction } from '../api/createCheckInAction'
import type { EmployeeCheckInFull } from '../model/types'
import styles from './CheckInButton.module.scss'

const MAX_FILE_SIZE = 3 * 1024 * 1024

function readAsDataUrl(file: File): Promise<string> {
	return new Promise((resolve, reject) => {
		const reader = new FileReader()
		reader.onload = () => resolve(reader.result as string)
		reader.onerror = () => reject(reader.error)
		reader.readAsDataURL(file)
	})
}

function formatTime(iso: string): string {
	return new Date(iso).toLocaleTimeString('ru-RU', {
		hour: '2-digit',
		minute: '2-digit',
	})
}

type CheckInButtonProps = {
	groupId: string
	groupName: string
	lessonId: string
	/** YYYY-MM-DD */
	date: string
	/** HH:mm */
	scheduledTime: string
	/** Если уже отмечался на этом уроке — покажем статус РЯДОМ с кнопкой (кнопка
	 * не блокируется — можно отметиться повторно, если ошибся или нужно заново) */
	existing: EmployeeCheckInFull | null
}

export function CheckInButton({
	groupId,
	groupName,
	lessonId,
	date,
	scheduledTime,
	existing,
}: CheckInButtonProps) {
	const router = useRouter()
	const inputRef = useRef<HTMLInputElement>(null)
	const [isPending, setIsPending] = useState(false)
	const [error, setError] = useState('')

	const handleFileSelected = async (event: React.ChangeEvent<HTMLInputElement>) => {
		const file = event.target.files?.[0]
		event.target.value = ''
		if (!file) return

		if (!file.type.startsWith('image/')) {
			setError('Нужно фото')
			return
		}
		if (file.size > MAX_FILE_SIZE) {
			setError('Файл слишком большой')
			return
		}

		setError('')
		setIsPending(true)
		try {
			const dataUrl = await readAsDataUrl(file)
			const result = await createCheckInAction({
				groupId,
				groupName,
				lessonId,
				date,
				scheduledTime,
				photoDataUrl: dataUrl,
			})
			if (!result.ok) {
				setError(result.error)
				return
			}
			router.refresh()
		} catch {
			setError('Не удалось прочитать фото')
		} finally {
			setIsPending(false)
		}
	}

	return (
		<div className={styles.wrap}>
			{existing ? (
				<span
					className={[
						styles.status,
						existing.status === 'late' ? styles.statusLate : styles.statusOnTime,
					].join(' ')}
				>
					{existing.status === 'late'
						? `Опоздал на ${existing.minutesLate} мин.`
						: 'Вовремя'}{' '}
					· {formatTime(existing.checkedInAt)}
				</span>
			) : null}
			<button
				type='button'
				className={styles.button}
				disabled={isPending}
				onClick={() => inputRef.current?.click()}
			>
				{isPending ? 'Отмечаю…' : existing ? 'Отметиться заново' : 'Я на месте'}
			</button>
			<input
				ref={inputRef}
				type='file'
				accept='image/*'
				capture='user'
				className={styles.hiddenInput}
				onChange={handleFileSelected}
			/>
			{error ? <span className={styles.error}>{error}</span> : null}
		</div>
	)
}
