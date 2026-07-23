/** Заявка на роль ментора / саппорта. */

export type StaffApplicationRole = 'mentor' | 'support'

export type StaffApplicationStatus = 'pending' | 'approved' | 'rejected'

export type StaffApplication = {
	id: string
	userId: string
	fullName: string
	phone: string
	login: string
	role: StaffApplicationRole
	status: StaffApplicationStatus
	/** YYYY-MM-DDTHH:mm:ss */
	createdAt: string
	reviewedAt: string | null
	reviewedByUserId: string | null
}

export type CreateStaffApplicationInput = Omit<
	StaffApplication,
	'id' | 'createdAt' | 'reviewedAt' | 'reviewedByUserId' | 'status'
>
