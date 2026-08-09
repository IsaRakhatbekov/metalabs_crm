'use client'

/** Планы с премией для менеджера — директор ставит цель, отмечает выполнение. */

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import type { LeaveReasonFull } from '@/entities/leave-reason'
import {
	formatEmployeeSalary,
	PlanProgressPanel,
	type EmployeePlan,
	type PlanProgressStudentOption,
} from '@/entities/employee'
import { Button } from '@/shared/ui/Button'
import { DateField } from '@/shared/ui/DateField'
import { DeadlineIcon } from '@/shared/ui/icons'
import { Input } from '@/shared/ui/Input'
import { Textarea } from '@/shared/ui/Textarea'
import { addEmployeePlanAction } from './addEmployeePlanAction'
import { markEmployeePlanFulfilledAction } from './markEmployeePlanFulfilledAction'
import styles from './page.module.scss'

type EmployeePlansBlockProps = {
	employeeId: string
	plans: EmployeePlan[]
	students: PlanProgressStudentOption[]
	leaveReasons: LeaveReasonFull[]
}

function formatDate(value: string): string {
	const [year, month, day] = value.split('-')
	if (!year || !month || !day) return value
	return `${day}.${month}.${year}`
}

export function EmployeePlansBlock({
	employeeId,
	plans,
	students,
	leaveReasons,
}: EmployeePlansBlockProps) {
	const router = useRouter()
	const [isPending, startTransition] = useTransition()
	const [fulfillingId, setFulfillingId] = useState<string | null>(null)
	const [title, setTitle] = useState('')
	const [targetValue, setTargetValue] = useState('')
	const [description, setDescription] = useState('')
	const [bonusAmount, setBonusAmount] = useState('')
	const [deadline, setDeadline] = useState('')
	const [error, setError] = useState('')

	const handleAddPlan = () => {
		setError('')
		startTransition(async () => {
			const result = await addEmployeePlanAction({
				employeeId,
				title,
				targetValue,
				description,
				bonusAmount,
				deadline,
			})
			if (!result.ok) {
				setError(result.error)
				return
			}
			setTitle('')
			setTargetValue('')
			setDescription('')
			setBonusAmount('')
			setDeadline('')
			router.refresh()
		})
	}

	const handleFulfill = (planId: string) => {
		setFulfillingId(planId)
		startTransition(async () => {
			await markEmployeePlanFulfilledAction({ employeeId, planId })
			setFulfillingId(null)
			router.refresh()
		})
	}

	const sortedPlans = [...plans].sort((a, b) =>
		b.createdAt.localeCompare(a.createdAt),
	)

	return (
		<section className={styles.financeSection}>
			<h2 className={styles.groupsTitle}>Планы и премии</h2>

			<div className={styles.planForm}>
				<div className={styles.planFormRow}>
					<Input
						label='Название плана'
						name='planTitle'
						value={title}
						onChange={event => setTitle(event.target.value)}
						autoComplete='off'
					/>
					<Input
						label='Цель (число)'
						name='planTarget'
						value={targetValue}
						onChange={event =>
							setTargetValue(event.target.value.replace(/\D/g, ''))
						}
						inputMode='numeric'
						autoComplete='off'
					/>
					<Input
						label='Премия за выполнение'
						name='planBonus'
						value={bonusAmount}
						onChange={event =>
							setBonusAmount(event.target.value.replace(/\D/g, ''))
						}
						inputMode='numeric'
						autoComplete='off'
					/>
				</div>

				<div className={styles.planDeadlineField}>
					<DateField
						label='Дедлайн'
						value={deadline}
						onChange={setDeadline}
					/>
				</div>

				<Textarea
					label='Описание'
					name='planDescription'
					value={description}
					onChange={event => setDescription(event.target.value)}
					rows={2}
				/>
				<div className={styles.advanceAction}>
					<Button
						type='button'
						onClick={handleAddPlan}
						disabled={
							isPending || !title || !targetValue || !bonusAmount || !deadline
						}
					>
						Поставить план
					</Button>
				</div>
			</div>

			{error ? <p className={styles.financeError}>{error}</p> : null}

			{sortedPlans.length === 0 ? (
				<p className={styles.empty}>Планов пока нет</p>
			) : (
				<ul className={styles.historyList}>
					{sortedPlans.map(plan => (
						<li key={plan.id} className={styles.planItem}>
							<div className={styles.planHead}>
								<strong className={styles.planTitleText}>{plan.title}</strong>
								<span
									className={[
										styles.statusPill,
										plan.status === 'fulfilled'
											? styles.statusActive
											: styles.statusPlanActive,
									].join(' ')}
								>
									{plan.status === 'fulfilled' ? 'Выполнен' : 'В работе'}
								</span>
							</div>
							<p className={styles.planMeta}>
								Цель: {plan.targetValue} · Премия:{' '}
								{formatEmployeeSalary(plan.bonusAmount)} ·{' '}
								<DeadlineIcon
									size={12}
									style={{ verticalAlign: '-2px', marginRight: 2 }}
								/>
								Дедлайн: {formatDate(plan.deadline)}
								{plan.status === 'fulfilled' && plan.fulfilledAt
									? ` · выполнен ${formatDate(plan.fulfilledAt)}`
									: ` · поставлен ${formatDate(plan.createdAt)}`}
							</p>
							{plan.description ? (
								<p className={styles.historyNote}>{plan.description}</p>
							) : null}
							{plan.status === 'active' ? (
								<>
									<PlanProgressPanel
										employeeId={employeeId}
										plan={plan}
										canLog={false}
										canRevoke
										students={students}
										leaveReasons={leaveReasons}
									/>
									<div className={styles.planAction}>
										<Button
											type='button'
											variant='secondary'
											onClick={() => handleFulfill(plan.id)}
											disabled={isPending && fulfillingId === plan.id}
										>
											Отметить выполненным
										</Button>
									</div>
								</>
							) : null}
						</li>
					))}
				</ul>
			)}
		</section>
	)
}
