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

export type {
	MonthPaymentBucket,
	MonthPaymentBuckets,
	MonthPaymentKind,
	MonthPaymentRow,
} from './model/calcMonthPaymentBuckets'

export { calcMonthPaymentBuckets } from './model/calcMonthPaymentBuckets'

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

export { updatePaymentAction } from './api/updatePaymentAction'

export { addPaymentRecordAction } from './api/addPaymentRecordAction'

export { paymentsMock } from './api/mocks'
