/** Договор студента: фото документа → распознавание ИИ → проверка → отправка менеджеру. */

import { ContractForm, getContractByStudentId } from '@/entities/contract'
import { getStudentById } from '@/entities/student'
import { getCurrentUser } from '@/features/auth'
import styles from './page.module.scss'

export default async function StudentContractPage() {
	const user = await getCurrentUser()
	const student = user?.profileId ? await getStudentById(user.profileId) : null

	if (!student) {
		return (
			<div className={styles.page}>
				<p className={styles.empty}>Студент не найден</p>
			</div>
		)
	}

	const contract = await getContractByStudentId(student.id)

	return (
		<div className={styles.page}>
			<header className={styles.header}>
				<h1 className={styles.title}>Договор</h1>
				<p className={styles.subtitle}>
					Сфотографируйте паспорт — данные распознаются автоматически, вы их
					проверяете и отправляете менеджеру для оформления
				</p>
			</header>

			<ContractForm contract={contract} />
		</div>
	)
}
