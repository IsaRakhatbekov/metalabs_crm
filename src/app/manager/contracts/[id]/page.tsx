/** Готовый договор студента — открыть и распечатать. */

import { notFound } from 'next/navigation'
import { ContractPrintView, getContractById } from '@/entities/contract'
import { getStudentById } from '@/entities/student'
import { getCurrentUser } from '@/features/auth'
import { PrintButton } from './PrintButton'
import styles from './page.module.scss'

type ManagerContractPageProps = {
	params: Promise<{ id: string }>
}

export default async function ManagerContractPage({
	params,
}: ManagerContractPageProps) {
	const { id } = await params
	const user = await getCurrentUser()

	if (!user || (user.role !== 'director' && user.role !== 'manager')) {
		notFound()
	}

	const contract = await getContractById(id)
	if (!contract) {
		notFound()
	}

	const student = await getStudentById(contract.studentId)

	return (
		<div className={styles.page}>
			<div className={styles.toolbar}>
				<PrintButton contractId={id} />
			</div>

			<ContractPrintView
				contract={contract}
				studentPhone={student?.phone ?? ''}
				studentEmail={student?.gmail ?? ''}
			/>
		</div>
	)
}
