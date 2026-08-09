/**
 * Плановая оплата студента из ежемесячной цены группы.
 * Индивидуальные суммы (followsGroupPrice = false) не перезаписываем.
 *
 * getGroupById импортируется напрямую из api/groupApi, а не из барреля
 * @/entities/group: тот баррель реэкспортирует syncGroupStudentsPaymentsAction
 * и buildGroupStudentRows, которые сами импортируют @/entities/payment —
 * импорт через барреля дал бы циклическую зависимость group ⇄ payment.
 */

import { getGroupById } from '@/entities/group/api/groupApi'
import {
	createPayment,
	getPaymentByStudentId,
	updatePayment,
} from './paymentApi'
import type { PaymentFull } from '../model/types'

function todayValue(): string {
	const now = new Date()
	const y = now.getFullYear()
	const m = String(now.getMonth() + 1).padStart(2, '0')
	const d = String(now.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

function advancePlannedDate(fromDate: string, paymentDay: number): string {
	const [yearRaw, monthRaw] = fromDate.split('-')
	let year = Number(yearRaw)
	let month = Number(monthRaw) + 1

	if (month > 12) {
		month = 1
		year += 1
	}

	const day = Math.min(Math.max(paymentDay, 1), 28)
	return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

function applyPaymentDayToSchedule(
	baseDate: string,
	paymentDay: number,
): string {
	const [yearRaw, monthRaw] = baseDate.split('-')
	const year = Number(yearRaw)
	const month = Number(monthRaw)
	const day = Math.min(Math.max(paymentDay, 1), 28)

	if (!Number.isInteger(year) || !Number.isInteger(month)) {
		return baseDate
	}

	let next = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
	const today = todayValue()

	if (next < today) {
		next = advancePlannedDate(next, day)
	}

	return next
}

/**
 * Создаёт или обновляет оплату студента по цене группы.
 * Индивидуальные профили и активную временную скидку по базе не ломает:
 * followsGroupPrice=false не трогаем; temp-поля не сбрасываем.
 */
export async function ensurePaymentFromGroup(
	studentId: string,
	groupId: string,
): Promise<PaymentFull | null> {
	if (!studentId || !groupId || groupId === 'unassigned') {
		return null
	}

	const group = await getGroupById(groupId)
	if (!group || group.price <= 0) {
		return null
	}

	const existing = await getPaymentByStudentId(studentId)
	if (existing) {
		if (!existing.followsGroupPrice) {
			return existing
		}
		if (existing.amount === group.price) {
			return existing
		}
		return updatePayment(existing.id, {
			amount: group.price,
			followsGroupPrice: true,
		})
	}

	const today = todayValue()
	const paymentDay = Math.min(Math.max(Number(today.slice(8, 10)), 1), 28)

	return createPayment({
		studentId,
		amount: group.price,
		followsGroupPrice: true,
		tempAmount: null,
		tempUntilMonth: null,
		paymentDay,
		nextPlannedDate: applyPaymentDayToSchedule(today, paymentDay),
	})
}

/**
 * После смены group.price — обновить только базу у тех, кто на плане группы.
 * Индивидуальные и temp-скидки не перезаписываем (temp живёт отдельно от amount).
 */
export async function syncPaymentsAmountForStudents(
	studentIds: string[],
	monthlyPrice: number,
): Promise<void> {
	if (!Number.isFinite(monthlyPrice) || monthlyPrice <= 0) return

	for (const studentId of studentIds) {
		const existing = await getPaymentByStudentId(studentId)

		if (existing) {
			if (!existing.followsGroupPrice) {
				continue
			}
			if (existing.amount !== monthlyPrice) {
				await updatePayment(existing.id, {
					amount: monthlyPrice,
					followsGroupPrice: true,
				})
			}
			continue
		}

		const today = todayValue()
		const paymentDay = Math.min(Math.max(Number(today.slice(8, 10)), 1), 28)
		await createPayment({
			studentId,
			amount: monthlyPrice,
			followsGroupPrice: true,
			tempAmount: null,
			tempUntilMonth: null,
			paymentDay,
			nextPlannedDate: applyPaymentDayToSchedule(today, paymentDay),
		})
	}
}
