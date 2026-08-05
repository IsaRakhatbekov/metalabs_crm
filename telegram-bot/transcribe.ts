import OpenAI, { toFile } from 'openai'
import { OPENAI_API_KEY } from './config'

const openai = new OpenAI({ apiKey: OPENAI_API_KEY })

/** Голосовое от Telegram — .ogg (Opus). Whisper принимает ogg напрямую, конвертация не нужна. */
export async function transcribeVoice(audio: Buffer): Promise<string> {
	const file = await toFile(audio, 'voice.ogg')

	const result = await openai.audio.transcriptions.create({
		file,
		model: 'whisper-1',
		language: 'ru',
	})

	return result.text.trim()
}
