import 'dotenv/config'

const telegramToken = process.env.TELEGRAM_BOT_TOKEN
const telegramChatID = process.env.TELEGRAM_CHAT_ID

export const telegramConfig = {
    telegramToken,
    telegramChatID,
    isConfigured : Boolean(telegramToken && telegramChatID) 
}

export default telegramConfig