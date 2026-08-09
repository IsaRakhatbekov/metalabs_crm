'use client'

import { useState } from 'react'
import styles from './GroupCard.module.scss'

type GroupCodeChipProps = {
	code: string
}

/**
 * Код группы на карточке в списке — кликабельный, копирует в буфер без захода
 * в саму группу. Карточка обычно обёрнута в <Link> (переход в группу),
 * поэтому клик по чипу гасит всплытие, иначе сработала бы навигация.
 */
export function GroupCodeChip({ code }: GroupCodeChipProps) {
	const [copied, setCopied] = useState(false)

	const handleCopy = async (event: React.MouseEvent<HTMLButtonElement>) => {
		event.preventDefault()
		event.stopPropagation()

		try {
			await navigator.clipboard.writeText(code)
			setCopied(true)
			window.setTimeout(() => setCopied(false), 1600)
		} catch {
			setCopied(false)
		}
	}

	return (
		<button
			type='button'
			className={[styles.code, copied ? styles.codeCopied : '']
				.filter(Boolean)
				.join(' ')}
			onClick={handleCopy}
			aria-label={copied ? 'Код скопирован' : `Скопировать код группы ${code}`}
		>
			{copied ? 'Скопировано' : code}
		</button>
	)
}
