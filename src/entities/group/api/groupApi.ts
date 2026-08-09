/**
 * API группы: моки или бэк.
 * Когда есть NEXT_PUBLIC_API_URL — все методы ходят на бэк.
 * Пути:
 *   GET    /groups
 *   GET    /groups?supportId=&mentorId=&status=
 *   GET    /groups/:id
 *   GET    /groups/by-code/:code
 *   POST   /groups
 *   PATCH  /groups/:id
 *   DELETE /groups/:id
 */

import { calcPlannedLessonsCount } from '@/entities/lesson'
import { generateGroupCode } from '../model/generateGroupCode'
import type {
	CreateGroupInput,
	GroupFull,
	GroupStatus,
	UpdateGroupInput,
} from '../model/types'
import { groupsMock } from './mocks'

const API_BASE = process.env.NEXT_PUBLIC_API_URL

export type GetGroupsParams = {
	supportId?: string
	mentorId?: string
	status?: GroupStatus
}

function createUniqueGroupCode(): string {
	let code = generateGroupCode()

	while (groupsMock.some(group => group.code === code)) {
		code = generateGroupCode()
	}

	return code
}

function buildQuery(params: GetGroupsParams): string {
	const search = new URLSearchParams()

	if (params.supportId) search.set('supportId', params.supportId)
	if (params.mentorId) search.set('mentorId', params.mentorId)
	if (params.status) search.set('status', params.status)

	const query = search.toString()
	return query ? `?${query}` : ''
}

function filterGroups(params: GetGroupsParams): GroupFull[] {
	return groupsMock.filter(group => {
		if (params.supportId && group.support.id !== params.supportId) return false
		if (params.mentorId && group.mentor.id !== params.mentorId) return false
		if (params.status && group.status !== params.status) return false
		return true
	})
}

async function readJson<T>(response: Response): Promise<T> {
	return response.json() as Promise<T>
}

/** Пока нет NEXT_PUBLIC_API_URL — моки. Когда бэк готов — достаточно прописать URL в .env */

export async function getGroups(
	params: GetGroupsParams = {},
): Promise<GroupFull[]> {
	if (API_BASE) {
		const response = await fetch(
			`${API_BASE}/groups${buildQuery(params)}`,
			{ cache: 'no-store' },
		)

		if (!response.ok) {
			throw new Error('Не удалось загрузить группы')
		}

		return readJson(response)
	}

	return filterGroups(params)
}

export async function getGroupById(id: string): Promise<GroupFull | null> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/groups/${id}`, {
			cache: 'no-store',
		})

		if (response.status === 404) {
			return null
		}

		if (!response.ok) {
			throw new Error('Не удалось загрузить группу')
		}

		return readJson(response)
	}

	return groupsMock.find(group => group.id === id) ?? null
}

export async function getGroupByCode(
	code: string,
): Promise<GroupFull | null> {
	const normalized = code.trim().toUpperCase()
	if (!normalized) return null

	if (API_BASE) {
		const response = await fetch(
			`${API_BASE}/groups/by-code/${encodeURIComponent(normalized)}`,
			{ cache: 'no-store' },
		)

		if (response.status === 404) {
			return null
		}

		if (!response.ok) {
			throw new Error('Не удалось найти группу по коду')
		}

		return readJson(response)
	}

	return (
		groupsMock.find(group => group.code.toUpperCase() === normalized) ?? null
	)
}

export async function createGroup(
	input: CreateGroupInput,
): Promise<GroupFull> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/groups`, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
			},
			body: JSON.stringify(input),
		})

		if (!response.ok) {
			throw new Error('Не удалось создать группу')
		}

		return readJson(response)
	}

	const group: GroupFull = {
		id: `group-${Date.now()}`,
		code: createUniqueGroupCode(),
		...input,
		plannedLessonsCount: calcPlannedLessonsCount(
			input.dates.start,
			input.dates.end,
			input.schedule.days,
		),
	}

	groupsMock.push(group)
	return group
}

export async function updateGroup(
	id: string,
	input: UpdateGroupInput,
): Promise<GroupFull | null> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/groups/${id}`, {
			method: 'PATCH',
			headers: {
				'Content-Type': 'application/json',
			},
			body: JSON.stringify(input),
		})

		if (response.status === 404) {
			return null
		}

		if (!response.ok) {
			throw new Error('Не удалось обновить группу')
		}

		return readJson(response)
	}

	const index = groupsMock.findIndex(group => group.id === id)

	if (index === -1) {
		return null
	}

	const previous = groupsMock[index]
	const updated: GroupFull = {
		...previous,
		...input,
		code: previous.code,
	}

	if (input.dates || input.schedule) {
		updated.plannedLessonsCount = calcPlannedLessonsCount(
			updated.dates.start,
			updated.dates.end,
			updated.schedule.days,
		)
	}

	groupsMock[index] = updated
	return updated
}

export async function deleteGroup(id: string): Promise<boolean> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/groups/${id}`, {
			method: 'DELETE',
		})

		if (response.status === 404) {
			return false
		}

		if (!response.ok) {
			throw new Error('Не удалось удалить группу')
		}

		return true
	}

	const index = groupsMock.findIndex(group => group.id === id)

	if (index === -1) {
		return false
	}

	groupsMock.splice(index, 1)
	return true
}

/**
 * Переносит снимок студента (id/имя/статус) в group.students нужной группы,
 * убирая его из остальных. Вызывается из entities/student при создании/правке
 * студента — держит моки согласованными без прямой мутации groupsMock снаружи
 * этого entity. На реальном бэке состав группы вычисляется на сервере, поэтому
 * при API_BASE это no-op.
 */
export function syncGroupMemberSnapshot(
	targetGroupId: string,
	member: { id: string; name: string; status: GroupFull['students'][number]['status'] },
): void {
	if (API_BASE) return

	for (const group of groupsMock) {
		group.students = group.students.filter(student => student.id !== member.id)
	}

	const targetGroup = groupsMock.find(group => group.id === targetGroupId)

	if (targetGroup) {
		targetGroup.students.push(member)
	}
}
