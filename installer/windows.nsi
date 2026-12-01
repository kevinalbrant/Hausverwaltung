!include "MUI2.nsh"

Name "Hausverwaltung"
OutFile "${OUT_FILE}"
InstallDir "$LOCALAPPDATA\Programs\Hausverwaltung"
RequestExecutionLevel user
Unicode true
SetCompressor /SOLID lzma

!define MUI_ABORTWARNING
!define MUI_FINISHPAGE_RUN "$INSTDIR\Hausverwaltung.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Hausverwaltung starten"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "German"

Section "Hausverwaltung installieren" Installieren
  SetShellVarContext current
  SetOutPath "$INSTDIR"
  File /r "${SOURCE_DIR}\*.*"
  WriteUninstaller "$INSTDIR\Uninstall.exe"

  CreateDirectory "$SMPROGRAMS\Hausverwaltung"
  CreateShortcut "$SMPROGRAMS\Hausverwaltung\Hausverwaltung.lnk" "$INSTDIR\Hausverwaltung.exe"
  CreateShortcut "$SMPROGRAMS\Hausverwaltung\Deinstallieren.lnk" "$INSTDIR\Uninstall.exe"
  CreateShortcut "$DESKTOP\Hausverwaltung.lnk" "$INSTDIR\Hausverwaltung.exe"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Hausverwaltung" "DisplayName" "Hausverwaltung"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Hausverwaltung" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Hausverwaltung" "UninstallString" '"$INSTDIR\Uninstall.exe"'
SectionEnd

Section "Uninstall"
  SetShellVarContext current
  Delete "$SMPROGRAMS\Hausverwaltung\Hausverwaltung.lnk"
  Delete "$SMPROGRAMS\Hausverwaltung\Deinstallieren.lnk"
  RMDir "$SMPROGRAMS\Hausverwaltung"
  Delete "$DESKTOP\Hausverwaltung.lnk"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Hausverwaltung"
  RMDir /r "$INSTDIR"
SectionEnd
