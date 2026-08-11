/**
 * Договор об обучении: студент фотографирует паспорт, ИИ распознаёт часть полей,
 * студент проверяет/правит и отправляет — менеджер открывает готовый документ и печатает.
 * Курс/цена/дата старта — снимок на момент отправки (не пересчитывается, если группа
 * потом изменится — юридический документ должен отражать то, что было при подписании).
 */

export type ContractStatus = 'draft' | 'submitted'

export type ContractFull = {
	id: string
	studentId: string
	/**
	 * Фото документа как data URL (base64) — тот же приём, что и avatarUrl студента.
	 * Две стороны отдельно: серия/номер/дата выдачи/кем выдан/адрес на ID-картах КР
	 * обычно печатаются на обороте, лицевая сторона их не содержит.
	 */
	documentFrontPhotoUrl: string | null
	documentBackPhotoUrl: string | null

	fullName: string
	birthDate: string | null
	documentType: string
	documentSeries: string
	documentNumber: string
	issueDate: string | null
	issuedBy: string
	address: string

	/** Снимок курса на момент отправки. */
	courseName: string
	courseStartDate: string | null
	monthlyPrice: number | null

	contractNumber: string
	status: ContractStatus
	createdAt: string
	updatedAt: string
	submittedAt: string | null
}

/** Создание: id/номер/статус/даты выдаёт API. */
export type CreateContractInput = Omit<
	ContractFull,
	'id' | 'contractNumber' | 'status' | 'createdAt' | 'updatedAt' | 'submittedAt'
>

/** studentId и contractNumber после создания не меняем. */
export type UpdateContractInput = Partial<
	Omit<ContractFull, 'id' | 'studentId' | 'contractNumber' | 'createdAt'>
>
