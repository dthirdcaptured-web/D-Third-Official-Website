# Run interactively on the owner's trusted machine before deploying the portal.
$ErrorActionPreference = "Stop"
$base = [uri](Read-Host "Supabase project URL")
if ($base.Scheme -ne "https" -or $base.Host -notlike "*.supabase.co") { throw "Use the project's HTTPS Supabase URL." }
$key = Read-Host "Supabase publishable key"
$email = Read-Host "Owner email"
$password = Read-Host "Owner password" -AsSecureString
function Invoke-AuthPost($path, $payload, $token) {
  $headers = @{ apikey = $key }
  if ($token) { $headers.Authorization = "Bearer $token" }
  Invoke-RestMethod -Method Post -MaximumRedirection 0 -TimeoutSec 20 -Uri ([uri]::new($base, "/auth/v1/$path")) -Headers $headers -ContentType "application/json" -Body ($payload | ConvertTo-Json -Compress)
}
$login = Invoke-AuthPost "token?grant_type=password" @{email=$email;password=[Net.NetworkCredential]::new("",$password).Password} ""
if ($login.user.factors | Where-Object { $_.status -eq "verified" -and $_.factor_type -eq "totp" }) { throw "This account already has a verified authenticator." }
$factor = Invoke-AuthPost "factors" @{factor_type="totp";friendly_name=("Studio " + (Get-Date -Format yyyyMMddHHmmss))} $login.access_token
Write-Host "Enter this setup key in the owner's authenticator, then clear the terminal after enrollment."
Write-Host $factor.totp.secret
$challenge = Invoke-AuthPost "factors/$($factor.id)/challenge" @{} $login.access_token
$code = Read-Host "Six-digit authenticator code"
$verified = Invoke-AuthPost "factors/$($factor.id)/verify" @{challenge_id=$challenge.id;code=$code} $login.access_token
if (!$verified.access_token) { throw "Enrollment failed." }
Write-Host "Enrollment verified. PORTAL_OWNER_ID is" $login.user.id
