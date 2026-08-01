$logPath = "C:\Users\Mesutt\.gemini\antigravity\brain\68744428-efc3-4d33-a300-a9c7614ac94f\.system_generated\logs\transcript_full.jsonl"
$lines = Get-Content $logPath
$lastContent = ""
foreach ($line in $lines) {
    if ($line -match "MuhurlemeTebligatiScreen.js" -and $line -match "write_to_file|replace_file_content") {
        $obj = $line | ConvertFrom-Json
        if ($obj.type -eq 'PLANNER_RESPONSE') {
            foreach ($tool in $obj.tool_calls) {
                if ($tool.name -eq 'write_to_file' -and $tool.args.TargetFile -match 'MuhurlemeTebligatiScreen.js') {
                    $lastContent = $tool.args.CodeContent
                }
            }
        }
    }
}
if ($lastContent) {
    Set-Content "src/screens/MuhurlemeTebligatiScreen.js" -Value $lastContent -Encoding UTF8
    Write-Host "Success!"
} else {
    Write-Host "Not found!"
}
