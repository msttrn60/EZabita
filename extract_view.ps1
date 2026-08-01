$logPath = "C:\Users\Mesutt\.gemini\antigravity\brain\68744428-efc3-4d33-a300-a9c7614ac94f\.system_generated\logs\transcript_full.jsonl"
$lines = Get-Content $logPath
$lastContent = ""
$inBlock = $false
foreach ($line in $lines) {
    if ($line -match '"type":"CODE_ACTION"') {
        $obj = $line | ConvertFrom-Json
        if ($obj.content -match "The following code has been modified to include a line number before every line") {
            if ($obj.content -match "MuhurlemeTebligatiScreen.js") {
                $lastContent = $obj.content
            }
        }
    }
}
if ($lastContent) {
    Set-Content "raw_view.txt" -Value $lastContent -Encoding UTF8
    Write-Host "Success!"
} else {
    Write-Host "Not found!"
}
