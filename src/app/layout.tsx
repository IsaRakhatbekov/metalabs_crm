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

/** Ставим data-theme до первой отрисовки, чтобы не мигала не та тема. */
const THEME_INIT_SCRIPT = `
(function () {
	try {
		var stored = localStorage.getItem('metalabs-theme');
		if (stored === 'light' || stored === 'dark') {
			document.documentElement.dataset.theme = stored;
		}
	} catch (e) {}
})();
`

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode
}>) {
	return (
		<html lang='ru' className={manrope.variable} suppressHydrationWarning>
			<head>
				<script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
			</head>
			<body>{children}</body>
		</html>
	)
}
