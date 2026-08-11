'use client'

import { Button } from '@/shared/ui/Button'
import styles from './page.module.scss'

type PrintButtonProps = {
	contractId: string
}

export function PrintButton({ contractId }: PrintButtonProps) {
	return (
		<div className={styles.buttons}>
			<Button
				type='button'
				variant='secondary'
				onClick={() => window.print()}
				className={styles.printButton}
			>
				Печать (браузер)
			</Button>
			<Button
				type='button'
				onClick={() => window.location.assign(`/manager/contracts/${contractId}/pdf`)}
				className={styles.printButton}
			>
				Скачать PDF
			</Button>
		</div>
	)
}
