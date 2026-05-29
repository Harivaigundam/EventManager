# Run this script as Administrator (right-click PowerShell -> Run as administrator)
# Fixes: "Could not move temporary workspace to immutable location"

Write-Host "Adding Windows Defender exclusions for Gradle/Android build..." -ForegroundColor Cyan

$paths = @(
    "C:\gradle-cache",
    "$env:USERPROFILE\.gradle",
    "C:\LLM ENGINEER\EventManager",
    "C:\Program Files\Android\Android Studio"
)

foreach ($path in $paths) {
    if (Test-Path $path) {
        Add-MpPreference -ExclusionPath $path
        Write-Host "  Added: $path" -ForegroundColor Green
    } else {
        Write-Host "  Skipped (not found): $path" -ForegroundColor Yellow
    }
}

Write-Host ""
Write-Host "Done. Now:" -ForegroundColor Cyan
Write-Host "  1. Close Android Studio completely"
Write-Host "  2. Open a normal PowerShell in your project folder"
Write-Host "  3. Run: npm run build:prod"
Write-Host "  4. Run: npx cap sync android"
Write-Host "  5. Run: npx cap open android"
Write-Host "  6. Click Run in Android Studio"
