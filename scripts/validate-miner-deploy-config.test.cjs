'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { test } = require('node:test');
const { validateDotenv } = require('./validate-miner-deploy-config.cjs');

const fixtureSiteKey = 'fake-site-key-for-tests-only';

function makeDotenv({ enabled = 'true', siteKey = fixtureSiteKey, scriptPath = 'https://miner.example.invalid/script.js', throttle = '0.5' } = {}) {
    return [
        `MINER_ENABLED=${enabled}`,
        `MINER_SITE_KEY=${siteKey}`,
        `MINER_SCRIPT_PATH=${scriptPath}`,
        `MINER_THROTTLE=${throttle}`,
    ].join('\n');
}

test('aceita configuracao completa por CDN HTTPS e caminho local', () => {
    assert.deepEqual(validateDotenv(makeDotenv()), []);
    assert.deepEqual(
        validateDotenv(makeDotenv({
            enabled: '"true" # ativado',
            siteKey: `"${fixtureSiteKey}" # chave ficticia`,
            scriptPath: '"https://miner.example.invalid/script.js" # caminho ficticio',
        })),
        []
    );
    assert.deepEqual(
        validateDotenv(makeDotenv({ scriptPath: 'miner/jiB0.php?f=RqH3.js' })),
        []
    );
});

test('interpreta MINER_ENABLED com semantica de truthiness do Laravel', () => {
    for (const enabled of ['true', '(true)', '1', 'yes', 'on']) {
        assert.deepEqual(validateDotenv(makeDotenv({ enabled })), [], `deveria aceitar ${enabled}`);
    }

    for (const enabled of ['false', '"false"', '(false)', '0', 'empty', '(empty)', 'null', '(null)', '']) {
        assert.deepEqual(
            validateDotenv(makeDotenv({ enabled })),
            ['MINER_ENABLED'],
            `deveria rejeitar ${enabled}`
        );
    }
});

test('identifica valores de chave ausentes segundo a interpretacao do Laravel', () => {
    for (const siteKey of ['""', 'empty', '(empty)', 'null', '(null)', 'false', '0']) {
        assert.deepEqual(
            validateDotenv(makeDotenv({ siteKey })),
            ['MINER_SITE_KEY'],
            `deveria considerar ausente ${siteKey}`
        );
    }
});

test('identifica uma variavel de configuracao totalmente ausente', () => {
    assert.deepEqual(
        validateDotenv('MINER_ENABLED=true'),
        ['MINER_SITE_KEY', 'MINER_SCRIPT_PATH', 'MINER_THROTTLE']
    );
});

test('exige limite de CPU numerico entre zero e um', () => {
    for (const throttle of ['0', '0.5', '0.7', '1', '"0.5" # limite valido']) {
        assert.deepEqual(
            validateDotenv(makeDotenv({ throttle })),
            [],
            `deveria aceitar ${throttle}`
        );
    }

    for (const throttle of ['', 'empty', 'null', '-0.1', '1.1', 'abc', '50%']) {
        assert.deepEqual(
            validateDotenv(makeDotenv({ throttle })),
            ['MINER_THROTTLE'],
            `deveria rejeitar ${throttle}`
        );
    }
});

test('rejeita caminho de script vazio ou invalido', () => {
    for (const scriptPath of ['', 'empty', 'null', '"https://miner.example.invalid/script.js"invalid', 'http://miner.example.invalid/script.js', 'javascript:alert(1)', '/miner/script.js', 'miner/../script.js']) {
        assert.deepEqual(
            validateDotenv(makeDotenv({ scriptPath })),
            ['MINER_SCRIPT_PATH'],
            `deveria rejeitar o caminho ${scriptPath}`
        );
    }
});

test('a mensagem do preflight lista apenas nomes de variaveis invalidas', () => {
    const invalidDotenv = makeDotenv({
        enabled: 'false',
        siteKey: fixtureSiteKey,
        scriptPath: 'javascript:fake-script-value',
        throttle: '2',
    });
    const result = spawnSync(process.execPath, [require.resolve('./validate-miner-deploy-config.cjs')], {
        env: { DOTENV: invalidDotenv },
        encoding: 'utf8',
    });
    const output = `${result.stdout}${result.stderr}`;

    assert.equal(result.status, 1);
    assert.match(output, /MINER_ENABLED/);
    assert.match(output, /MINER_SCRIPT_PATH/);
    assert.match(output, /MINER_THROTTLE/);
    assert.doesNotMatch(output, new RegExp(fixtureSiteKey));
    assert.doesNotMatch(output, /fake-script-value/);
});

test('o preflight aceita uma configuracao ficticia completa', () => {
    const result = spawnSync(process.execPath, [require.resolve('./validate-miner-deploy-config.cjs')], {
        env: { DOTENV: makeDotenv() },
        encoding: 'utf8',
    });

    assert.equal(result.status, 0);
    assert.match(result.stdout, /Preflight da configuração do minerador aprovado/);
    assert.doesNotMatch(result.stdout, new RegExp(fixtureSiteKey));
});