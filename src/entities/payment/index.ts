/** Публичное API сущности Оплата (§3.9). */

export type {
	AddPaymentRecordInput,
	CreatePaymentInput,
	PaymentDeferral,
	PaymentFull,
	PaymentMethod,
	PaymentRecord,
	PaymentScheduleItem,
	PaymentStatus,
	UpdatePaymentInput,
} from './model/types'

export type {
	PaymentAmountSource,
	ResolvedPaymentAmount,
} from './model/resolveEffectivePaymentAmount'
export {
	addMonthsToMonthKey,
	calcTempUntilMonth,
	isTempDiscountActive,
	resolveEffectivePaymentAmount,
} from './model/resolveEffectivePaymentAmount'

export type {
	MonthPaymentBucket,
	MonthPaymentBuckets,
	MonthPaymentKind,
	MonthPaymentRow,
} from './model/calcMonthPaymentBuckets'

export { calcMonthPaymentBuckets } from './model/calcMonthPaymentBuckets'

export type { ActiveDeferralRow } from './model/collectActiveDeferrals'
export { collectActiveDeferrals } from './model/collectActiveDeferrals'

export type { UpcomingPaymentRow } from './model/calcUpcomingPayments'
export { calcUpcomingPayments } from './model/calcUpcomingPayments'

export type { MonthlyIncomePoint } from './model/calcMonthlyIncomeSeries'
export { calcMonthlyIncomeSeries } from './model/calcMonthlyIncomeSeries'
export type { IncomeForRange, IncomeRangeRow } from './model/calcIncomeForRange'
export { calcIncomeForRange } from './model/calcIncomeForRange'
export type { FinanceSeriesPoint } from './model/calcIncomeSeriesForRange'
export { calcIncomeSeriesForRange } from './model/calcIncomeSeriesForRange'

export type {
	MonthFinanceReport,
	MonthFinanceReportRow,
} from './model/buildMonthFinanceReport'
export { buildMonthFinanceReport } from './model/buildMonthFinanceReport'

export type { MonthOption } from './model/listRecentMonths'
export { listRecentMonths } from './model/listRecentMonths'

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

export {
	ensurePaymentFromGroup,
	syncPaymentsAmountForStudents,
} from './api/ensurePaymentFromGroup'

export { updatePaymentAction } from './api/updatePaymentAction'

export { addPaymentRecordAction } from './api/addPaymentRecordAction'

