/**
 * API аудиторий.
 * Когда есть NEXT_PUBLIC_API_URL:
 *   GET    /classrooms
 *   POST   /classrooms
 *   PATCH  /classrooms/:id
 *   DELETE /classrooms/:id
 */

import type {
	ClassroomFull,
	CreateClassroomInput,
	UpdateClassroomInput,
} from '../model/types'
import { classroomsMock } from './mocks'

const API_BASE = process.env.NEXT_PUBLIC_API_URL

async function readJson<T>(response: Response): Promise<T> {
	return response.json() as Promise<T>
}

export async function getClassrooms(): Promise<ClassroomFull[]> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/classrooms`, {
			cache: 'no-store',
		})
		if (!response.ok) throw new Error('Не удалось загрузить аудитории')
		return readJson(response)
	}

	return [...classroomsMock]
}

export async function getClassroomById(
	id: string,
): Promise<ClassroomFull | null> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/classrooms/${id}`, {
			cache: 'no-store',
		})
		if (response.status === 404) return null
		if (!response.ok) throw new Error('Не удалось загрузить аудиторию')
		return readJson(response)
	}

	return classroomsMock.find(item => item.id === id) ?? null
}

export async function createClassroom(
	input: CreateClassroomInput,
): Promise<ClassroomFull> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/classrooms`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(input),
		})
		if (!response.ok) throw new Error('Не удалось создать аудиторию')
		return readJson(response)
	}

	const name = input.name.trim()
	if (!name) throw new Error('Укажите название')

	const classroom: ClassroomFull = {
		id: `room-${Date.now()}`,
		name,
	}
	classroomsMock.push(classroom)
	return classroom
}

export async function updateClassroom(
	id: string,
	input: UpdateClassroomInput,
): Promise<ClassroomFull | null> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/classrooms/${id}`, {
			method: 'PATCH',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(input),
		})
		if (response.status === 404) return null
		if (!response.ok) throw new Error('Не удалось обновить аудиторию')
		return readJson(response)
	}

	const index = classroomsMock.findIndex(item => item.id === id)
	if (index === -1) return null

	const updated: ClassroomFull = {
		...classroomsMock[index],
		...(input.name !== undefined ? { name: input.name.trim() } : {}),
	}
	classroomsMock[index] = updated
	return updated
}

export async function deleteClassroom(id: string): Promise<boolean> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/classrooms/${id}`, {
			method: 'DELETE',
		})
		if (response.status === 404) return false
		if (!response.ok) throw new Error('Не удалось удалить аудиторию')
		return true
	}

	const index = classroomsMock.findIndex(item => item.id === id)
	if (index === -1) return false
	classroomsMock.splice(index, 1)
	return true
}
