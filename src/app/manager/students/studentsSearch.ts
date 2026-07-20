export function buildStudentsHref(query: string, page?: number) {
	const params = new URLSearchParams()
	const trimmed = query.trim()

	if (trimmed) params.set('q', trimmed)
	if (page && page > 1) params.set('page', String(page))

	const search = params.toString()
	return search ? `/manager/students?${search}` : '/manager/students'
}
