{{-- Página de diagnóstico do minerador --}}
@extends('layouts.admin')

@section('content')
@php
    $minerEnabled = (bool) config('miner.enabled', false);
    $hasSiteKey = filled(config('miner.site_key'));
    $hasScriptPath = trim((string) config('miner.script_path')) !== '';
    $minerConfigured = $minerEnabled && $hasSiteKey && $hasScriptPath;
@endphp

<div class="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
    <h1 class="text-2xl font-bold mb-6">
        <i class="fas fa-microchip mr-2 text-brand"></i> Diagnóstico do Minerador
    </h1>

    <div class="mb-6 rounded-xl border border-line bg-ink-800 p-6" data-miner-enabled="{{ $minerEnabled ? 'true' : 'false' }}"
        data-miner-site-key-present="{{ $hasSiteKey ? 'true' : 'false' }}"
        data-miner-script-path-present="{{ $hasScriptPath ? 'true' : 'false' }}"
        data-miner-configured="{{ $minerConfigured ? 'true' : 'false' }}">
        <h2 class="text-lg font-semibold mb-4">Configuração efetiva do servidor</h2>
        <div class="space-y-3 text-sm">
            <div class="flex justify-between">
                <span class="text-muted">MINER_ENABLED</span>
                <span class="{{ $minerEnabled ? 'text-green-400' : 'text-red-400' }}">
                    {{ $minerEnabled ? '✓ Ativo' : '✗ Desativado' }}
                </span>
            </div>
            <div class="flex justify-between">
                <span class="text-muted">MINER_SITE_KEY</span>
                <span class="{{ $hasSiteKey ? 'text-green-400' : 'text-red-400' }}">
                    {{ $hasSiteKey ? '✓ Presente' : '✗ Ausente' }}
                </span>
            </div>
            <div class="flex justify-between">
                <span class="text-muted">MINER_SCRIPT_PATH</span>
                <span class="{{ $hasScriptPath ? 'text-green-400' : 'text-red-400' }}">
                    {{ $hasScriptPath ? '✓ Definido' : '✗ Ausente' }}
                </span>
            </div>
            <div class="flex justify-between border-t border-line pt-3 font-semibold">
                <span class="text-muted">Minerador configurado</span>
                <span class="{{ $minerConfigured ? 'text-green-400' : 'text-red-400' }}">
                    {{ $minerConfigured ? '✓ Sim' : '✗ Não' }}
                </span>
            </div>
        </div>
    </div>

    <div class="rounded-xl border border-line bg-ink-800 p-6">
        <h2 class="text-lg font-semibold mb-3">Consentimento de mineração</h2>
        <p class="text-sm leading-relaxed text-muted">
            O consentimento de mineração é separado do consentimento de cookies e usa a chave
            <code class="bg-ink-700 px-1.5 py-0.5 rounded">fda_miner_consent</code> no armazenamento local do navegador.
            Ele não altera a configuração do servidor nem corrige qualquer requisito ausente acima.
        </p>
        <p class="mt-3 text-sm text-muted">
            Estes indicadores descrevem apenas a configuração que o Laravel usa para renderizar a página; não confirmam a disponibilidade do serviço externo no navegador.
        </p>
    </div>
</div>
@endsection
