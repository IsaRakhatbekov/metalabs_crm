import { Inter, JetBrains_Mono } from 'next/font/google'

const inter = Inter({
	subsets: ['latin', 'cyrillic'],
	variable: '--font-portfolio',
	display: 'swap',
})

const jetbrains = JetBrains_Mono({
	subsets: ['latin', 'cyrillic'],
	variable: '--font-portfolio-mono',
	display: 'swap',
})

export default function PortfolioLayout({
	children,
}: {
	children: React.ReactNode
}) {
	return (
		<div className={`${inter.variable} ${jetbrains.variable}`}>{children}</div>
	)
}
