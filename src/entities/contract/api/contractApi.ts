/**
 * API договора: моки или бэк.
 * Один студент — один (постоянно редактируемый) договор, не история версий.
 * Пути:
 *   GET   /contracts?studentId=&status=
 *   GET   /contracts/:id
 *   POST  /contracts
 *   PATCH /contracts/:id
 */

import type {
	ContractFull,
	ContractStatus,
	CreateContractInput,
	UpdateContractInput,
} from '../model/types'
import { contractsMock } from './mocks'

const API_BASE = process.env.NEXT_PUBLIC_API_URL

export type GetContractsParams = {
	studentId?: string
	status?: ContractStatus
}

function nowIso(): string {
	return new Date().toISOString()
}

function buildQuery(params: GetContractsParams): string {
	const search = new URLSearchParams()
	if (params.studentId) search.set('studentId', params.studentId)
	if (params.status) search.set('status', params.status)
	const query = search.toString()
	return query ? `?${query}` : ''
}

async function readJson<T>(response: Response): Promise<T> {
	return response.json() as Promise<T>
}

export async function getContracts(
	params: GetContractsParams = {},
): Promise<ContractFull[]> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/contracts${buildQuery(params)}`, {
			cache: 'no-store',
		})
		if (!response.ok) throw new Error('Не удалось загрузить договоры')
		return readJson(response)
	}

	return contractsMock.filter(item => {
		if (params.studentId && item.studentId !== params.studentId) return false
		if (params.status && item.status !== params.status) return false
		return true
	})
}

export async function getContractByStudentId(
	studentId: string,
): Promise<ContractFull | null> {
	const list = await getContracts({ studentId })
	return list[0] ?? null
}

export async function getContractById(id: string): Promise<ContractFull | null> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/contracts/${id}`, {
			cache: 'no-store',
		})
		if (response.status === 404) return null
		if (!response.ok) throw new Error('Не удалось загрузить договор')
		return readJson(response)
	}

	return contractsMock.find(item => item.id === id) ?? null
}

export async function createContract(
	input: CreateContractInput,
): Promise<ContractFull> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/contracts`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(input),
		})
		if (!response.ok) throw new Error('Не удалось создать договор')
		return readJson(response)
	}

	const now = nowIso()
	const contract: ContractFull = {
		id: `contract-${Date.now()}`,
		...input,
		contractNumber: String(contractsMock.length + 1).padStart(4, '0'),
		status: 'draft',
		createdAt: now,
		updatedAt: now,
		submittedAt: null,
	}

	contractsMock.push(contract)
	return contract
}

export async function updateContract(
	id: string,
	input: UpdateContractInput,
): Promise<ContractFull | null> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/contracts/${id}`, {
			method: 'PATCH',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(input),
		})
		if (response.status === 404) return null
		if (!response.ok) throw new Error('Не удалось обновить договор')
		return readJson(response)
	}

	const index = contractsMock.findIndex(item => item.id === id)
	if (index === -1) return null

	const updated: ContractFull = {
		...contractsMock[index],
		...input,
		updatedAt: nowIso(),
	}

	contractsMock[index] = updated
	return updated
}
