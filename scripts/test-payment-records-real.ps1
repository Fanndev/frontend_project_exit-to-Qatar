param(
    [string]$BackendPath = (Join-Path $PSScriptRoot '..\..\project-exit-to-Qatar'),
    [int]$Port = 8029
)
$ErrorActionPreference = 'Stop'
$frontendRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$backendRoot = (Resolve-Path $BackendPath).Path
if (!(Test-Path (Join-Path $backendRoot 'manage.py'))) { throw 'Backend checkout is required (mounted read-only).' }
$runId = [Guid]::NewGuid().ToString('N').Substring(0, 8)
$qaNetwork = "exit-payments-qa-$runId"
$qaHttpNetwork = "exit-payments-http-$runId"
$qaDatabase = "exit-payments-db-$runId"
$qaWeb = "exit-payments-web-$runId"
$evidenceRoot = Join-Path $frontendRoot ".qa_runtime\payment-records-$runId"
New-Item -ItemType Directory -Path $evidenceRoot -Force | Out-Null
$madeNetwork = $false; $madeHttpNetwork = $false; $madeDatabase = $false; $madeWeb = $false
try {
    docker network create --internal $qaNetwork | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Could not create isolated QA network.' }; $madeNetwork = $true
    docker network create $qaHttpNetwork | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Could not create loopback HTTP network.' }; $madeHttpNetwork = $true
    docker run -d --name $qaDatabase --network $qaNetwork --network-alias qa-payment-db --tmpfs /var/lib/postgresql/data -e POSTGRES_DB=qa_payment_records -e POSTGRES_USER=qa_payments -e POSTGRES_PASSWORD=disposable-qa-only postgres:15-alpine | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Could not start temporary QA database.' }; $madeDatabase = $true
    $dbReady = $false
    for ($attempt = 0; $attempt -lt 60; $attempt++) {
        docker exec $qaDatabase pg_isready -U qa_payments -d qa_payment_records 2>$null | Out-Null
        if ($LASTEXITCODE -eq 0) { $dbReady = $true; break }
        Start-Sleep -Milliseconds 500
    }
    if (!$dbReady) { throw 'Temporary database did not become ready.' }
    $fixtureRoot = Join-Path $frontendRoot 'tests\fixtures'
    docker create --name $qaWeb --network $qaNetwork -p "127.0.0.1:${Port}:8000" --read-only --tmpfs /tmp -v "${backendRoot}:/app:ro" -v "${fixtureRoot}:/qa:ro" -v "${evidenceRoot}:/evidence" -e PAYMENT_RECORDS_QA=1 -e PYTHONPATH=/qa:/app -e DJANGO_SETTINGS_MODULE=payment_records_settings -e PYTHON_DOTENV_DISABLED=1 -e PYTHONDONTWRITEBYTECODE=1 exittoqatar-test-runner:local python /qa/payment_records_server.py | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Could not create disposable Django service.' }; $madeWeb = $true
    # Docker Desktop does not publish ports on an internal-only network.
    # Only the web runner joins this second network; DB stays internal and outbound HTTP is blocked in settings.
    docker network connect $qaHttpNetwork $qaWeb
    if ($LASTEXITCODE -ne 0) { throw 'Could not expose loopback-only QA HTTP.' }
    docker start $qaWeb | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Could not start disposable Django service.' }
    $httpReady = $false
    for ($attempt = 0; $attempt -lt 180; $attempt++) {
        if (Test-Path (Join-Path $evidenceRoot 'fixture.json')) {
            try { Invoke-WebRequest -UseBasicParsing -Uri "http://127.0.0.1:$Port/api/v1/admin/reports/payment-records/" -TimeoutSec 2 | Out-Null }
            catch { if ($_.Exception.Response -and [int]$_.Exception.Response.StatusCode -eq 401) { $httpReady = $true; break } }
        }
        Start-Sleep -Milliseconds 500
    }
    if (!$httpReady) { throw 'Disposable Django service did not become ready.' }
    $env:PAYMENT_RECORDS_QA = '1'
    $env:PAYMENT_RECORDS_QA_FIXTURE = Join-Path $evidenceRoot 'fixture.json'
    $env:PAYMENT_RECORDS_QA_URL = "http://127.0.0.1:$Port"
    $env:PAYMENT_RECORDS_QA_OUTPUT = $evidenceRoot
    Push-Location $frontendRoot
    try {
        node tests/payment-records-real.mjs
        if ($LASTEXITCODE -ne 0) { throw 'Payment-records real HTTP/browser integration failed.' }
    } finally { Pop-Location }
    Write-Output "Evidence: $evidenceRoot"
} finally {
    $ErrorActionPreference = 'Continue'
    if ($madeWeb) {
        docker logs $qaWeb 2>&1 | Out-File (Join-Path $evidenceRoot 'django.log') -Encoding utf8
        docker rm -f $qaWeb | Out-Null
    }
    if ($madeDatabase) { docker rm -f $qaDatabase | Out-Null }
    if ($madeNetwork) { docker network rm $qaNetwork | Out-Null }
    if ($madeHttpNetwork) { docker network rm $qaHttpNetwork | Out-Null }
}
