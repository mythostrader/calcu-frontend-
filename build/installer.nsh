; Automatically close any running instance of National Billing Software before install/update
!macro customInit
  nsExec::Exec '"$SYSDIR\taskkill.exe" /F /IM "National Billing Software.exe" /T'
  Pop $0
  nsExec::Exec '"$SYSDIR\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -NonInteractive -WindowStyle Hidden -Command "Stop-Process -Name ''National Billing Software'' -Force -ErrorAction SilentlyContinue"'
  Pop $0
  Sleep 800
!macroend

!macro customCheckAppRunning
  nsExec::Exec '"$SYSDIR\taskkill.exe" /F /IM "National Billing Software.exe" /T'
  Pop $0
  nsExec::Exec '"$SYSDIR\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -NonInteractive -WindowStyle Hidden -Command "Stop-Process -Name ''National Billing Software'' -Force -ErrorAction SilentlyContinue"'
  Pop $0
  Sleep 1000
!macroend
