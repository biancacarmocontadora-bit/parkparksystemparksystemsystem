Dim oShell
Set oShell = CreateObject("WScript.Shell")

Dim base
base = "C:\Users\Bem-vindo(a)\Documents\Claude\Projects\SISTEMA FINANCEIRO\parking-system"

' Matar processos antigos
oShell.Run "taskkill /F /IM node.exe", 0, True
WScript.Sleep 2000

' Iniciar Backend com diretorio correto (/D define pasta de trabalho)
oShell.Run "cmd /c start """" /D """ & base & "\backend"" ""C:\Program Files\nodejs\node.exe"" ""src\app.js""", 0, False
WScript.Sleep 4000

' Iniciar Frontend com diretorio correto
oShell.Run "cmd /c start """" /D """ & base & "\frontend"" ""C:\Program Files\nodejs\node.exe"" ""node_modules\vite\bin\vite.js""", 0, False
WScript.Sleep 7000

' Abrir navegador
oShell.Run "http://localhost:5173", 1, False
