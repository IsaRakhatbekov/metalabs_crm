import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/features/auth'
import { homePathForRole } from '@/entities/user'

export default async function Home() {
	const user = await getCurrentUser()

	if (!user) {
		redirect('/login')
	}

	redirect(homePathForRole(user.role))
}
