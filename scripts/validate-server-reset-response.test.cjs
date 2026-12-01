'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { test } = require('node:test');
const { isSuccessfulResetResponse } = require('./validate-server-reset-response.cjs');

test('confirma somente respostas HTTP 2xx com JSON de sucesso', () => {
    assert.equal(isSuccessfulResetResponse('200', '{"status":"success"}'), true);
    assert.equal(isSuccessfulResetResponse('403', '{"status":"success"}'), false);
    assert.equal(isSuccessfulResetResponse('200', '{"status":"partial"}'), false);
    assert.equal(isSuccessfulResetResponse('200', '<html>desafio</html>'), false);
    assert.equal(isSuccessfulResetResponse('000', ''), false);
});

test('a falha do reset informa status sem imprimir o corpo recebido', () => {
    const responseBody = '{"status":"error","token":"reset-secret-test-placeholder"}';
    const result = spawnSync(process.execPath, [require.resolve('./validate-server-reset-response.cjs')], {
        env: { RESET_STATUS: '403', RESET_BODY: responseBody },
        encoding: 'utf8',
    });
    const output = `${result.stdout}${result.stderr}`;

    assert.equal(result.status, 1);
    assert.match(output, /HTTP 403/);
    assert.doesNotMatch(output, /reset-secret-test-placeholder/);
    assert.doesNotMatch(output, /Invalid deploy key/);
});