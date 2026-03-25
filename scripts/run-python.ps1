param(
  [Parameter(Mandatory = $true, Position = 0)]
  [string]$ScriptPath,
  [Parameter(ValueFromRemainingArguments = $true)]
  [string[]]$ScriptArgs
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$resolvedScriptPath = (Resolve-Path -LiteralPath $ScriptPath).Path

$candidates = [System.Collections.Generic.List[string]]::new()
$seen = @{}

function Add-Candidate {
  param([string]$Value)
  if ([string]::IsNullOrWhiteSpace($Value)) {
    return
  }

  $normalized = $Value.ToLowerInvariant()
  if ($normalized.Contains("\windowsapps\")) {
    return
  }

  if (-not $seen.ContainsKey($normalized)) {
    $seen[$normalized] = $true
    $candidates.Add($Value)
  }
}

function Try-Run {
  param(
    [string]$Executable,
    [string[]]$Arguments
  )

  try {
    & $Executable @Arguments
    return ($LASTEXITCODE -eq 0)
  } catch {
    return $false
  }
}

foreach ($commandName in @("python", "python3", "py")) {
  foreach ($command in (Get-Command $commandName -All -ErrorAction SilentlyContinue)) {
    Add-Candidate $command.Source
  }
}

foreach ($candidate in $candidates) {
  $lowerCandidate = $candidate.ToLowerInvariant()

  if ($lowerCandidate.EndsWith("\py.exe")) {
    if (Try-Run -Executable $candidate -Arguments (@("-3", $resolvedScriptPath) + $ScriptArgs)) {
      exit 0
    }
    if (Try-Run -Executable $candidate -Arguments (@($resolvedScriptPath) + $ScriptArgs)) {
      exit 0
    }
    continue
  }

  if (Try-Run -Executable $candidate -Arguments (@($resolvedScriptPath) + $ScriptArgs)) {
    exit 0
  }
}

Write-Error "Unable to run $ScriptPath with a working python executable."
exit 1
