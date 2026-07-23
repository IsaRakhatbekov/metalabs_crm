import type { Metadata } from 'next'
import { Manrope } from 'next/font/google'
import './globals.css'

const manrope = Manrope({
	subsets: ['latin', 'cyrillic'],
	variable: '--font-manrope',
	display: 'swap',
})

/**
 * Иконки — через file conventions Next.js (не metadata.icons):
 *   app/favicon.ico
 *   app/icon.png
 *   app/apple-icon.png
 * @see https://nextjs.org/docs/app/api-reference/file-conventions/metadata/app-icons
 */
export const metadata: Metadata = {
	title: 'MetaLabs CRM',
	description: 'CRM для управления группами и студентами MetaLabs',
}

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode
}>) {
	return (
		<html lang='ru' className={manrope.variable}>
			<body>{children}</body>
		</html>
	)
}
