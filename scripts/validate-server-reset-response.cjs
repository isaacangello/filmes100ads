'use strict';

function isSuccessfulResetResponse(status, body) {
    const statusCode = Number(status);

    if (!Number.isInteger(statusCode) || statusCode < 200 || statusCode >= 300) {
        return false;
    }

    try {
        return JSON.parse(String(body)).status === 'success';
    } catch {
        return false;
    }
}

if (require.main === module) {
    const status = process.env.RESET_STATUS || '';

    if (!isSuccessfulResetResponse(status, process.env.RESET_BODY || '')) {
        const statusLabel = /^\d{3}$/.test(status) ? `HTTP ${status}` : 'resposta inválida';
        console.error(`::error::Limpeza de cache não confirmada (${statusLabel}).`);
        process.exitCode = 1;
    } else {
        console.log('Limpeza de cache confirmada.');
    }
}

module.exports = { isSuccessfulResetResponse };