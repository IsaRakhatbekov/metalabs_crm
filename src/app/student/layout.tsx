import { getCurrentUser } from '@/features/auth'
import { StudentShell } from './StudentShell'

export default async function StudentLayout({
	children,
}: {
	children: React.ReactNode
}) {
	const user = await getCurrentUser()

	return (
		<StudentShell roles={user?.roles ?? []} activeRole={user?.role ?? 'student'}>
			{children}
		</StudentShell>
	)
}
