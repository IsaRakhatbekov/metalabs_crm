/** Публичное API сущности Оплата (§3.9). */

export type {
	AddPaymentRecordInput,
	CreatePaymentInput,
	PaymentFull,
	PaymentMethod,
	PaymentRecord,
	PaymentStatus,
	UpdatePaymentInput,
} from './model/types'

export type { GetPaymentsParams } from './api/paymentApi'

export {
	addPaymentRecord,
	createPayment,
	deletePayment,
	getPaymentById,
	getPaymentByStudentId,
	getPayments,
	updatePayment,
} from './api/paymentApi'

export { paymentsMock } from './api/mocks'
