'use strict';

const https = require('node:https');
const { URLSearchParams } = require('node:url');
const { solveChallenge } = require('./solve-antibot.cjs');
const { isSuccessfulResetResponse } = require('./validate-server-reset-response.cjs');

const RESET_URL = process.env.RESET_URL || 'https://filmes100ads.free.nf/server-reset.php';

function postReset(url, cookies, key) {
    return new Promise((resolve, reject) => {
        const target = new URL(url);
        const body = new URLSearchParams({ key }).toString();

        const request = https.request({
            hostname: target.hostname,
            port: target.port || 443,
            path: target.pathname + target.search,
            method: 'POST',
            rejectUnauthorized: false,
            headers: {
                'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36',
                'Content-Type': 'application/x-www-form-urlencoded',
                'Content-Length': Buffer.byteLength(body),
                ...(cookies ? { Cookie: cookies } : {})
            }
        }, (response) => {
            let data = '';

            response.on('data', chunk => data += chunk);
            response.on('end', () => resolve({ status: response.statusCode, body: data }));
        });

        request.setTimeout(30000, () => request.destroy(new Error('timeout')));
        request.on('error', reject);
        request.write(body);
        request.end();
    });
}

async function main() {
    const key = process.env.DEPLOY_KEY || '';

    if (!key) {
        console.error('::error::DEPLOY_KEY não configurado para a limpeza de cache.');
        process.exitCode = 1;
        return;
    }

    const target = new URL(RESET_URL);

    if (target.protocol !== 'https:') {
        console.error('::error::A URL de limpeza de cache deve usar HTTPS.');
        process.exitCode = 1;
        return;
    }

    const challengeUrl = new URL('/', target).href;
    const { cookies } = await solveChallenge(challengeUrl);
    const response = await postReset(RESET_URL, cookies, key);

    if (!isSuccessfulResetResponse(response.status, response.body)) {
        const statusLabel = /^\d{3}$/.test(String(response.status))
            ? `HTTP ${response.status}`
            : 'resposta inválida';

        console.error(`::error::Limpeza de cache não confirmada (${statusLabel}).`);
        process.exitCode = 1;
        return;
    }

    console.log('Limpeza de cache confirmada.');
}

main().catch(error => {
    console.error(`::error::Falha ao solicitar limpeza de cache: ${error.message}`);
    process.exitCode = 1;
});
