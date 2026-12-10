; HD Gestão — instalador para Windows (NSIS, compilado em Linux sem wine)
Unicode true
SetCompressor /SOLID lzma
!include "MUI2.nsh"
!include "x64.nsh"

!define NOME "HD Gestão"
!define VERSAO "1.2.0"
!define EMPRESA "KingBalas Ltd"
!define EXE "HD Gestao.exe"
!define CHAVE_UNINST "Software\Microsoft\Windows\CurrentVersion\Uninstall\HDGestao"

Name "${NOME}"
OutFile "..\dist\HDGestao_Setup_${VERSAO}.exe"
InstallDir "$LOCALAPPDATA\Programs\${NOME}"
InstallDirRegKey HKCU "Software\HDGestao" "Pasta"
RequestExecutionLevel user
BrandingText "${NOME} ${VERSAO} — ${EMPRESA}"
VIProductVersion "${VERSAO}.0"
VIAddVersionKey /LANG=2070 "ProductName" "${NOME}"
VIAddVersionKey /LANG=2070 "CompanyName" "${EMPRESA}"
VIAddVersionKey /LANG=2070 "FileDescription" "Instalador do ${NOME}"
VIAddVersionKey /LANG=2070 "FileVersion" "${VERSAO}"
VIAddVersionKey /LANG=2070 "ProductVersion" "${VERSAO}"
VIAddVersionKey /LANG=2070 "LegalCopyright" "© 2026 ${EMPRESA}"

!define MUI_ICON "icon.ico"
!define MUI_UNICON "icon.ico"
!define MUI_ABORTWARNING
!define MUI_WELCOMEPAGE_TITLE "Instalar o ${NOME}"
!define MUI_WELCOMEPAGE_TEXT "Gestão do grupo HD Serviços: fábrica de blocos e pavê, transportes e frota, clientes e finanças — num só programa.$\r$\n$\r$\nFunciona sem internet. Os dados ficam guardados neste computador.$\r$\n$\r$\nClique em Seguinte para continuar."
!define MUI_FINISHPAGE_RUN "$INSTDIR\${EXE}"
!define MUI_FINISHPAGE_RUN_TEXT "Abrir o ${NOME} agora"

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Portuguese"

Function .onInit
  ${IfNot} ${RunningX64}
    MessageBox MB_ICONSTOP "O ${NOME} precisa do Windows de 64 bits (Windows 10 ou 11)."
    Abort
  ${EndIf}
  SetRegView 64
FunctionEnd

Section "Programa" SecPrincipal
  SectionIn RO
  ; se o programa estiver aberto, pede para fechar
  tentar:
  ClearErrors
  IfFileExists "$INSTDIR\${EXE}" 0 copiar
  FileOpen $0 "$INSTDIR\${EXE}" a
  IfErrors 0 fechado
    MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "O ${NOME} está aberto. Feche o programa e clique em Repetir." IDRETRY tentar
    Abort
  fechado:
  FileClose $0
  copiar:
  SetOutPath "$INSTDIR"
  RMDir /r "$INSTDIR\resources"
  RMDir /r "$INSTDIR\locales"
  File /r "..\dist\win-unpacked\*.*"
  WriteUninstaller "$INSTDIR\Desinstalar ${NOME}.exe"

  CreateShortCut "$DESKTOP\${NOME}.lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\${EXE}" 0
  CreateDirectory "$SMPROGRAMS\${NOME}"
  CreateShortCut "$SMPROGRAMS\${NOME}\${NOME}.lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\${EXE}" 0
  CreateShortCut "$SMPROGRAMS\${NOME}\Desinstalar ${NOME}.lnk" "$INSTDIR\Desinstalar ${NOME}.exe"

  WriteRegStr HKCU "Software\HDGestao" "Pasta" "$INSTDIR"
  WriteRegStr HKCU "${CHAVE_UNINST}" "DisplayName" "${NOME}"
  WriteRegStr HKCU "${CHAVE_UNINST}" "DisplayVersion" "${VERSAO}"
  WriteRegStr HKCU "${CHAVE_UNINST}" "Publisher" "${EMPRESA}"
  WriteRegStr HKCU "${CHAVE_UNINST}" "DisplayIcon" "$INSTDIR\${EXE}"
  WriteRegStr HKCU "${CHAVE_UNINST}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${CHAVE_UNINST}" "UninstallString" '"$INSTDIR\Desinstalar ${NOME}.exe"'
  WriteRegDWORD HKCU "${CHAVE_UNINST}" "NoModify" 1
  WriteRegDWORD HKCU "${CHAVE_UNINST}" "NoRepair" 1
SectionEnd

Section "Uninstall"
  ; os DADOS (em %APPDATA%\HD Gestão) NÃO são apagados
  Delete "$DESKTOP\${NOME}.lnk"
  RMDir /r "$SMPROGRAMS\${NOME}"
  RMDir /r "$INSTDIR"
  DeleteRegKey HKCU "${CHAVE_UNINST}"
  DeleteRegKey HKCU "Software\HDGestao"
  MessageBox MB_ICONINFORMATION "O ${NOME} foi removido.$\r$\n$\r$\nOs seus dados e backups continuam guardados em:$\r$\n$APPDATA\${NOME}"
SectionEnd
