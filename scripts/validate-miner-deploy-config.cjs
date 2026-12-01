'use strict';

const { URL } = require('node:url');

function parseValue(rawValue) {
    const value = rawValue.trim();

    if (value.startsWith('"') || value.startsWith("'")) {
        const quote = value[0];
        let escaped = false;

        for (let index = 1; index < value.length; index += 1) {
            if (escaped) {
                escaped = false;
                continue;
            }

            if (value[index] === '\\' && quote === '"') {
                escaped = true;
                continue;
            }

            if (value[index] === quote) {
                const remainder = value.slice(index + 1);

                if (remainder.trim() !== '' && !/^\s+#/.test(remainder)) {
                    return null;
                }

                return value.slice(1, index);
            }
        }

        return null;
    }

    return value.replace(/\s+#.*$/, '').trim();
}

function parseDotenv(dotenv) {
    const values = Object.create(null);
    const lines = String(dotenv || '').replace(/^\uFEFF/, '').split(/\r?\n/);

    for (const line of lines) {
        const trimmedLine = line.trim();

        if (trimmedLine === '' || trimmedLine.startsWith('#')) {
            continue;
        }

        const assignment = trimmedLine.replace(/^export\s+/, '');
        const separator = assignment.indexOf('=');

        if (separator < 0) {
            continue;
        }

        const name = assignment.slice(0, separator).trim();

        if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) {
            continue;
        }

        values[name] = parseValue(assignment.slice(separator + 1));
    }

    return values;
}

function laravelValue(value) {
    if (value === null || value === undefined) {
        return null;
    }

    switch (String(value).toLowerCase()) {
        case 'true':
        case '(true)':
            return true;
        case 'false':
        case '(false)':
            return false;
        case 'empty':
        case '(empty)':
            return '';
        case 'null':
        case '(null)':
            return null;
        default:
            return value;
    }
}

function laravelTruthy(value) {
    const resolvedValue = laravelValue(value);

    return typeof resolvedValue === 'string'
        ? resolvedValue !== '' && resolvedValue !== '0'
        : Boolean(resolvedValue);
}

function hasValue(value) {
    const resolvedValue = laravelValue(value);

    return typeof resolvedValue === 'string'
        && resolvedValue.trim() !== ''
        && resolvedValue.trim() !== '0';
}

function isValidThrottle(value) {
    const resolvedValue = laravelValue(value);

    if (typeof resolvedValue === 'number') {
        return Number.isFinite(resolvedValue) && resolvedValue >= 0 && resolvedValue <= 1;
    }

    if (typeof resolvedValue !== 'string' || resolvedValue.trim() === '') {
        return false;
    }

    const throttle = Number(resolvedValue.trim());

    return Number.isFinite(throttle) && throttle >= 0 && throttle <= 1;
}

function isValidScriptPath(value) {
    if (!hasValue(value) || /[\s\u0000-\u001f\\#]/.test(value)) {
        return false;
    }

    if (/^https:\/\//i.test(value)) {
        try {
            const url = new URL(value);

            return url.protocol === 'https:' && url.hostname !== '' && url.username === '' && url.password === '';
        } catch {
            return false;
        }
    }

    if (/^[A-Za-z][A-Za-z0-9+.-]*:/.test(value) || value.startsWith('/') || value.startsWith('//')) {
        return false;
    }

    const pathname = value.split('?', 1)[0];
    let decodedPath;

    try {
        decodedPath = decodeURIComponent(pathname);
    } catch {
        return false;
    }

    return pathname !== ''
        && !decodedPath.startsWith('/')
        && !decodedPath.includes('\\')
        && !decodedPath.split('/').includes('..')
        && /^[A-Za-z0-9._~!$&'()*+,;=:@%/-]+(?:\?[A-Za-z0-9._~!$&'()*+,;=:@%/?-]*)?$/.test(value);
}

function validateDotenv(dotenv) {
    const values = parseDotenv(dotenv);
    const invalidVariables = [];

    if (!laravelTruthy(values.MINER_ENABLED)) {
        invalidVariables.push('MINER_ENABLED');
    }

    if (!hasValue(values.MINER_SITE_KEY)) {
        invalidVariables.push('MINER_SITE_KEY');
    }

    if (!isValidScriptPath(values.MINER_SCRIPT_PATH)) {
        invalidVariables.push('MINER_SCRIPT_PATH');
    }

    if (!isValidThrottle(values.MINER_THROTTLE)) {
        invalidVariables.push('MINER_THROTTLE');
    }

    return invalidVariables;
}

if (require.main === module) {
    const invalidVariables = validateDotenv(process.env.DOTENV);

    if (invalidVariables.length > 0) {
        console.error(`::error::Configuração do minerador inválida. Verifique: ${invalidVariables.join(', ')}. Os valores foram omitidos.`);
        process.exitCode = 1;
    } else {
        console.log('Preflight da configuração do minerador aprovado.');
    }
}

module.exports = { isValidScriptPath, isValidThrottle, laravelTruthy, laravelValue, parseDotenv, validateDotenv };