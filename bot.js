/**
 * Mini Taxi Simulator — Telegram Bot
 * Uses only Node.js built-in "https" — no extra npm packages needed.
 *
 * Run:  node bot.js
 */

'use strict';

const https = require('https');

// ─── CONFIG ─────────────────────────────────────────────────────────────────
const BOT_TOKEN = '8788317093:AAEX4E8JroaafY1DUk2H062EfIwWJeffpXk';

/**
 * URL вашего WebApp.
 * • Во время разработки: запустите `npx ngrok http 3000` и подставьте
 *   полученный https-адрес (Telegram требует HTTPS).
 * • На продакшене: укажите ваш задеплоенный https-домен.
 */
const WEB_APP_URL = process.env.WEB_APP_URL || 'https://YOUR_NGROK_OR_DEPLOYED_URL';

const API = `https://api.telegram.org/bot${BOT_TOKEN}`;
// ────────────────────────────────────────────────────────────────────────────

/** Простой HTTPS-запрос к Telegram Bot API (возвращает Promise). */
function apiRequest(method, body = {}) {
    return new Promise((resolve, reject) => {
        const data = JSON.stringify(body);
        const url = new URL(`${API}/${method}`);

        const req = https.request(
            {
                hostname: url.hostname,
                path: url.pathname,
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Content-Length': Buffer.byteLength(data),
                },
            },
            (res) => {
                let raw = '';
                res.on('data', (c) => (raw += c));
                res.on('end', () => {
                    try {
                        resolve(JSON.parse(raw));
                    } catch {
                        reject(new Error('JSON parse error: ' + raw));
                    }
                });
            }
        );

        req.on('error', reject);
        req.write(data);
        req.end();
    });
}

/** Отправляет сообщение с inline-клавиатурой. */
async function sendWelcome(chatId, firstName) {
    const name = firstName ? ` ${firstName}` : '';

    await apiRequest('sendMessage', {
        chat_id: chatId,
        parse_mode: 'HTML',
        text:
            `🚕 <b>Добро пожаловать в Мини Такси Симулятор${name}!</b>\n\n` +
            `Управляй флотом такси в Нью-Йорке:\n` +
            `• 🏙️ Выбери штаб-квартиру прямо на карте Манхэттена\n` +
            `• 🚗 Нанимай водителей и отправляй их в поездки\n` +
            `• 💰 Управляй комиссией и бонусами\n` +
            `• 📋 Подписывай спонсорские контракты\n\n` +
            `<i>Нажми кнопку ниже, чтобы начать игру!</i>`,
        reply_markup: {
            inline_keyboard: [
                [
                    {
                        text: '🚕 Открыть симулятор',
                        web_app: { url: WEB_APP_URL },
                    },
                ],
            ],
        },
    });
}

/** Long-polling — забирает обновления с offset. */
let offset = 0;

async function poll() {
    try {
        const result = await apiRequest('getUpdates', {
            offset,
            timeout: 30,
            allowed_updates: ['message'],
        });

        if (!result.ok) {
            console.error('❌ Telegram error:', result.description);
            return;
        }

        for (const update of result.result) {
            offset = update.update_id + 1;

            const msg = update.message;
            if (!msg || !msg.text) continue;

            const cmd = msg.text.split(' ')[0].toLowerCase();

            if (cmd === '/start') {
                const firstName = msg.from?.first_name;
                console.log(`👤 /start от ${firstName ?? 'Unknown'} (chat: ${msg.chat.id})`);
                await sendWelcome(msg.chat.id, firstName);
            }
        }
    } catch (err) {
        console.error('⚠️  Polling error:', err.message);
    }

    // Следующий запрос сразу после обработки.
    setImmediate(poll);
}

// ─── START ───────────────────────────────────────────────────────────────────
(async () => {
    // Проверяем токен.
    const me = await apiRequest('getMe');
    if (!me.ok) {
        console.error('❌ Неверный токен или бот недоступен:', me.description);
        process.exit(1);
    }

    console.log(`✅ Бот запущен: @${me.result.username}`);
    console.log(`🌐 WebApp URL: ${WEB_APP_URL}`);

    if (WEB_APP_URL.includes('YOUR_NGROK')) {
        console.warn(
            '\n⚠️  ВНИМАНИЕ: Укажите реальный HTTPS-URL в переменной WEB_APP_URL.\n' +
            '   Пример: WEB_APP_URL=https://xxxx.ngrok.io node bot.js\n' +
            '   Или замените значение по умолчанию прямо в bot.js\n'
        );
    }

    poll();
})();
