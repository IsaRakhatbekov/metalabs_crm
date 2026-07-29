/** Секция ИИ-инструментов: центральный текст + плитки со стеблями к рельсам. */

import type { ReactNode } from 'react'
import styles from './AiToolsSection.module.scss'

type Tool = {
	name: string
	icon: ReactNode
}

function IconBox({ children }: { children: ReactNode }) {
	return (
		<svg viewBox='0 0 24 24' width='22' height='22' aria-hidden fill='currentColor'>
			{children}
		</svg>
	)
}

const LEFT_TOOLS: Tool[] = [
	{
		name: 'Vercel',
		icon: (
			<IconBox>
				<path d='M12 2L22 20H2L12 2Z' />
			</IconBox>
		),
	},
	{
		name: 'OpenAI',
		icon: (
			<IconBox>
				<path d='M22.282 9.821a5.985 5.985 0 0 0-.516-4.91 6.046 6.046 0 0 0-6.51-2.9A6.065 6.065 0 0 0 4.981 4.18a5.985 5.985 0 0 0-3.998 2.9 6.046 6.046 0 0 0 .743 7.097 5.98 5.98 0 0 0 .51 4.911 6.051 6.051 0 0 0 6.515 2.9A5.985 5.985 0 0 0 13.26 24a6.056 6.056 0 0 0 5.774-4.27 5.986 5.986 0 0 0 3.997-2.9 6.056 6.056 0 0 0-.747-7.009zM13.26 22.43a4.476 4.476 0 0 1-2.876-1.04l.141-.081 4.779-2.758a.795.795 0 0 0 .392-.681v-6.737l2.02 1.168a.071.071 0 0 1 .038.052v5.583a4.504 4.504 0 0 1-4.494 4.494zM3.6 18.304a4.47 4.47 0 0 1-.535-3.01l.142.085 4.783 2.759a.771.771 0 0 0 .78 0l5.843-3.369v2.332a.08.08 0 0 1-.033.062L9.74 19.95a4.5 4.5 0 0 1-6.14-1.646zM2.34 7.896a4.485 4.485 0 0 1 2.365-1.973V11.6a.766.766 0 0 0 .388.676l5.815 3.355-2.02 1.168a.076.076 0 0 1-.071 0L3.54 13.27a4.5 4.5 0 0 1-1.2-5.374zm16.08 3.845-5.833-3.387L14.607 7.2a.075.075 0 0 1 .071 0l4.83 2.786a4.494 4.494 0 0 1-.676 8.105v-5.677a.79.79 0 0 0-.409-.673zm2.01-3.023-.141-.085-4.784-2.742a.776.776 0 0 0-.785 0L9.409 9.23V6.897a.066.066 0 0 1 .028-.061l4.83-2.787a4.5 4.5 0 0 1 6.163 4.669zM8.307 12.863l-2.02-1.163a.08.08 0 0 1-.038-.057V6.074a4.5 4.5 0 0 1 7.375-3.453l-.142.08L8.704 5.46a.795.795 0 0 0-.392.681zm1.097-2.065L12 9.314l2.598 1.498v2.99L12 15.3l-2.597-1.498z' />
			</IconBox>
		),
	},
	{
		name: 'Supabase',
		icon: (
			<IconBox>
				<path d='M11.9 1.006c-.192.04-.4.16-.55.33L2.52 12.1c-.47.56-.1 1.41.63 1.41h7.2v9.08c0 .9 1.15 1.28 1.7.56l8.83-10.77c.47-.56.1-1.41-.63-1.41h-7.2V1.916c0-.5-.35-.92-.85-.91z' />
			</IconBox>
		),
	},
	{
		name: 'GitHub',
		icon: (
			<IconBox>
				<path d='M12 2C6.477 2 2 6.584 2 12.253c0 4.53 2.865 8.37 6.839 9.724.5.094.682-.222.682-.493 0-.243-.009-.888-.014-1.743-2.782.618-3.369-1.372-3.369-1.372-.455-1.178-1.11-1.49-1.11-1.49-.908-.635.069-.622.069-.622 1.003.072 1.53 1.053 1.53 1.053.892 1.563 2.341 1.111 2.91.85.091-.66.35-1.111.636-1.367-2.22-.258-4.555-1.138-4.555-5.065 0-1.119.39-2.033 1.029-2.75-.103-.259-.446-1.3.098-2.71 0 0 .84-.275 2.75 1.05A9.35 9.35 0 0 1 12 6.914a9.35 9.35 0 0 1 2.504.345c1.909-1.325 2.747-1.05 2.747-1.05.546 1.41.203 2.451.1 2.71.64.717 1.028 1.631 1.028 2.75 0 3.937-2.338 4.804-4.566 5.057.359.317.679.943.679 1.901 0 1.372-.012 2.477-.012 2.814 0 .273.18.591.688.491C19.138 20.62 22 16.78 22 12.253 22 6.584 17.523 2 12 2z' />
			</IconBox>
		),
	},
]

const RIGHT_TOOLS: Tool[] = [
	{
		name: 'Maps',
		icon: (
			<IconBox>
				<path d='M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z' />
			</IconBox>
		),
	},
	{
		name: 'Notion',
		icon: (
			<IconBox>
				<path d='M4.5 4.5h12.2L19.5 7v12.5H7.3L4.5 17V4.5zm2.2 2.2v9.6l1.8 1.4h8.8V7.8l-1.6-1.1H6.7zm2.4 2.1h1.6v6.2H9.1V8.8zm3.2 0h3.4v1.3h-1.8v4.9h-1.6V8.8z' />
			</IconBox>
		),
	},
	{
		name: 'Gmail',
		icon: (
			<IconBox>
				<path d='M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4-8 5L4 8V6l8 5 8-5v2z' />
			</IconBox>
		),
	},
	{
		name: 'Linear',
		icon: (
			<IconBox>
				<path d='M2.86 15.66a9.84 9.84 0 0 0 5.48 5.48L21.14 8.34A9.84 9.84 0 0 0 15.66 2.86L2.86 15.66zm1.72-7.76A9.84 9.84 0 0 1 15.66 2.86L2.86 15.66a9.84 9.84 0 0 1 1.72-7.76z' />
			</IconBox>
		),
	},
]

function ToolTile({ tool }: { tool: Tool }) {
	return (
		<div className={styles.tile} title={tool.name}>
			<span className={styles.icon}>{tool.icon}</span>
			<span className={styles.srOnly}>{tool.name}</span>
		</div>
	)
}

export function AiToolsSection() {
	return (
		<section
			id='ai-tools'
			className={styles.section}
			aria-labelledby='ai-tools-title'
		>
			<div className={styles.frame}>
				<div className={styles.railTop} aria-hidden />
				<div className={styles.railBottom} aria-hidden />

				<div className={styles.layout}>
					<div className={`${styles.cluster} ${styles.clusterLeft}`}>
						{LEFT_TOOLS.map(tool => (
							<div key={tool.name} className={styles.nodeUp}>
								<span className={styles.stem} aria-hidden />
								<ToolTile tool={tool} />
							</div>
						))}
					</div>

					<div className={styles.copy}>
						<h2 id='ai-tools-title' className={styles.title}>
							Работаем с ИИ-инструментами
						</h2>
						<p className={styles.lead}>
							Студенты пишут код и собирают продукты на стеке, которым пользуются
							команды в продакшене.
						</p>
					</div>

					<div className={`${styles.cluster} ${styles.clusterRight}`}>
						{RIGHT_TOOLS.map(tool => (
							<div key={tool.name} className={styles.nodeDown}>
								<ToolTile tool={tool} />
								<span className={styles.stem} aria-hidden />
							</div>
						))}
					</div>
				</div>
			</div>
		</section>
	)
}
