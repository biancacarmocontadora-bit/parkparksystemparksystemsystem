/**
 * Impressão ESC/POS direta — sem depender do driver gráfico do Windows.
 * Gera os bytes de comando e envia via API WinSpool (raw).
 */

const { execFileSync } = require('child_process');
const POWERSHELL = 'C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe';
const fs   = require('fs');
const path = require('path');
const os   = require('os');

const PRINTER_NAME = 'Engworks EWT80';

// ─── ESC/POS helpers ────────────────────────────────────────────────────────

const ESC = 0x1B;
const GS  = 0x1D;

function init()        { return [ESC, 0x40]; }
function alignLeft()   { return [ESC, 0x61, 0x00]; }
function alignCenter() { return [ESC, 0x61, 0x01]; }
function boldOn()      { return [ESC, 0x45, 0x01]; }
function boldOff()     { return [ESC, 0x45, 0x00]; }
function sizeDouble()  { return [GS,  0x21, 0x11]; }  // 2x width + 2x height
function sizeBig()     { return [GS,  0x21, 0x10]; }  // 2x height only
function sizeNormal()  { return [GS,  0x21, 0x00]; }
function feedLines(n)  { return [ESC, 0x64, n]; }
function cutPaper()    { return [GS,  0x56, 0x42, 0x05]; } // partial cut + feed 5

function line(txt) {
  // Converter caracteres especiais para ASCII seguro
  const safe = String(txt)
    .replace(/[ãâàáä]/gi, 'a').replace(/[êèéë]/gi, 'e')
    .replace(/[îìíï]/gi, 'i').replace(/[õôòóö]/gi, 'o')
    .replace(/[ûùúü]/gi, 'u').replace(/[ç]/gi, 'c')
    .replace(/[Ã]/g,'A').replace(/[Ç]/g,'C').replace(/[Õ]/g,'O');
  return [...Buffer.from(safe + '\n', 'ascii')];
}

function separator() {
  return line('--------------------------------');
}

function fmtDate(d) {
  if (!d) return '';
  const [y, m, day] = d.split('-');
  return `${day}/${m}/${y}`;
}
function fmtTime(t) { return t ? String(t).slice(0, 5) : ''; }
function fmtPlate(p) {
  const c = String(p).toUpperCase().replace(/[^A-Z0-9]/g,'');
  return c.length > 3 ? `${c.slice(0,3)}-${c.slice(3)}` : c;
}
function fmtMins(total) {
  if (!total && total !== 0) return '';
  const h = Math.floor(total / 60), m = total % 60;
  if (h === 0) return `${m}min`;
  return m === 0 ? `${h}h` : `${h}h ${m}min`;
}
function fmtMoney(v) {
  return 'R$ ' + Number(v).toFixed(2).replace('.', ',');
}
function fmtCPF(cpf) {
  const d = String(cpf).replace(/\D/g,'');
  if (d.length !== 11) return cpf;
  return `${d.slice(0,3)}.${d.slice(3,6)}.${d.slice(6,9)}-${d.slice(9)}`;
}
function padRow(label, value, width = 32) {
  const row = label + value;
  if (row.length <= width) return row.padEnd(width);
  return row.slice(0, width);
}

// ─── Monta ticket de ENTRADA ────────────────────────────────────────────────

function buildEntryTicket(vehicle) {
  const bytes = [];

  const push = (...args) => args.forEach(a => Array.isArray(a) ? bytes.push(...a) : bytes.push(a));

  push(...init());
  push(...alignCenter());
  push(...boldOn());
  push(...line('ESTACIONAMENTO'));
  push(...boldOff());
  push(...line('TICKET DE ENTRADA'));
  push(...separator());

  push(...alignLeft());
  push(...line(`Data   : ${fmtDate(vehicle.entry_date)}`));
  push(...line(`Entrada: ${fmtTime(vehicle.entry_time)}`));
  push(...separator());

  push(...alignCenter());
  push(...boldOn());
  push(...sizeDouble());
  push(...line(fmtPlate(vehicle.plate)));
  push(...sizeNormal());
  push(...boldOff());

  if (vehicle.model) push(...alignLeft(), ...line(`Modelo : ${vehicle.model}`));
  if (vehicle.color) push(...alignLeft(), ...line(`Cor    : ${vehicle.color}`));

  push(...separator());
  push(...alignCenter());
  push(...line('Guarde este comprovante'));
  push(...line(`No. ${String(vehicle.id).padStart(6, '0')}`));
  push(...feedLines(4));
  push(...cutPaper());

  return Buffer.from(bytes);
}

// ─── Monta recibo de SAÍDA ───────────────────────────────────────────────────

function buildExitReceipt(vehicle, cpf) {
  const bytes = [];
  const push = (...args) => args.forEach(a => Array.isArray(a) ? bytes.push(...a) : bytes.push(a));

  const exitDate = vehicle.exit_date || vehicle.entry_date;

  push(...init());
  push(...alignCenter());
  push(...boldOn());
  push(...line('ESTACIONAMENTO'));
  push(...boldOff());
  push(...line('RECIBO DE SAIDA'));
  push(...separator());

  push(...boldOn());
  push(...sizeDouble());
  push(...line(fmtPlate(vehicle.plate)));
  push(...sizeNormal());
  push(...boldOff());

  if (vehicle.model || vehicle.color) {
    push(...alignCenter());
    const info = [vehicle.model, vehicle.color].filter(Boolean).join(' | ');
    push(...line(info));
  }

  if (cpf) {
    push(...alignLeft());
    push(...line(`CPF    : ${fmtCPF(cpf)}`));
  }

  push(...separator());
  push(...alignLeft());
  push(...line(`Entrada: ${fmtDate(vehicle.entry_date)} ${fmtTime(vehicle.entry_time)}`));
  push(...line(`Saida  : ${fmtDate(exitDate)} ${fmtTime(vehicle.exit_time)}`));
  push(...line(`Tempo  : ${fmtMins(vehicle.total_minutes)}`));
  push(...separator());

  push(...alignCenter());
  push(...boldOn());
  push(...line('VALOR A PAGAR'));
  push(...sizeDouble());
  push(...line(fmtMoney(vehicle.total_value)));
  push(...sizeNormal());
  push(...boldOff());

  push(...separator());
  push(...line('Obrigado pela preferencia!'));
  push(...line(`No. ${String(vehicle.id).padStart(6, '0')}`));
  push(...feedLines(4));
  push(...cutPaper());

  return Buffer.from(bytes);
}

// ─── Envia bytes brutos para a impressora via WinSpool ───────────────────────

function sendRawToPrinter(printerName, data) {
  const tmpBin = path.join(os.tmpdir(), `escpos_${Date.now()}.bin`);
  const tmpPS  = path.join(os.tmpdir(), `escpos_${Date.now()}.ps1`);

  fs.writeFileSync(tmpBin, data);

  const ps = `
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public class RawPrint {
  [StructLayout(LayoutKind.Sequential, CharSet=CharSet.Ansi)]
  public class DOCINFO {
    [MarshalAs(UnmanagedType.LPStr)] public string pDocName;
    [MarshalAs(UnmanagedType.LPStr)] public string pOutputFile;
    [MarshalAs(UnmanagedType.LPStr)] public string pDataType;
  }
  [DllImport("winspool.Drv",EntryPoint="OpenPrinterA",SetLastError=true,CharSet=CharSet.Ansi)]
  public static extern bool OpenPrinter(string name, out IntPtr hPrinter, IntPtr pd);
  [DllImport("winspool.Drv",EntryPoint="ClosePrinter")]
  public static extern bool ClosePrinter(IntPtr hPrinter);
  [DllImport("winspool.Drv",EntryPoint="StartDocPrinterA",SetLastError=true,CharSet=CharSet.Ansi)]
  public static extern bool StartDocPrinter(IntPtr hPrinter, int level, [In,MarshalAs(UnmanagedType.LPStruct)] DOCINFO di);
  [DllImport("winspool.Drv",EntryPoint="EndDocPrinter")]
  public static extern bool EndDocPrinter(IntPtr hPrinter);
  [DllImport("winspool.Drv",EntryPoint="StartPagePrinter")]
  public static extern bool StartPagePrinter(IntPtr hPrinter);
  [DllImport("winspool.Drv",EntryPoint="EndPagePrinter")]
  public static extern bool EndPagePrinter(IntPtr hPrinter);
  [DllImport("winspool.Drv",EntryPoint="WritePrinter",SetLastError=true)]
  public static extern bool WritePrinter(IntPtr hPrinter, IntPtr pBytes, int dwCount, out int dwWritten);
}
"@

$printerName = "${printerName.replace(/\\/g,'\\\\').replace(/"/g,'\\"')}"
$file        = "${tmpBin.replace(/\\/g,'\\\\')}"
$bytes  = [System.IO.File]::ReadAllBytes($file)
$hPrt   = [IntPtr]::Zero
if ([RawPrint]::OpenPrinter($printerName, [ref]$hPrt, [IntPtr]::Zero)) {
  $di = New-Object RawPrint+DOCINFO
  $di.pDocName  = "ESC/POS"
  $di.pDataType = "RAW"
  if ([RawPrint]::StartDocPrinter($hPrt, 1, $di)) {
    [RawPrint]::StartPagePrinter($hPrt) | Out-Null
    $ptr = [System.Runtime.InteropServices.Marshal]::AllocHGlobal($bytes.Length)
    [System.Runtime.InteropServices.Marshal]::Copy($bytes, 0, $ptr, $bytes.Length)
    $written = 0
    [RawPrint]::WritePrinter($hPrt, $ptr, $bytes.Length, [ref]$written) | Out-Null
    [System.Runtime.InteropServices.Marshal]::FreeHGlobal($ptr)
    [RawPrint]::EndPagePrinter($hPrt) | Out-Null
    [RawPrint]::EndDocPrinter($hPrt) | Out-Null
    Write-Output "OK:$written"
  }
  [RawPrint]::ClosePrinter($hPrt) | Out-Null
} else {
  Write-Output "ERRO:impressora nao encontrada"
}
Remove-Item "$file" -Force -ErrorAction SilentlyContinue
`;

  fs.writeFileSync(tmpPS, ps, 'utf8');

  try {
    const out = execFileSync(
      POWERSHELL,
      ['-ExecutionPolicy', 'Bypass', '-NonInteractive', '-File', tmpPS],
      { encoding: 'utf8', timeout: 15000 }
    ).trim();
    return out;
  } finally {
    try { fs.unlinkSync(tmpPS); } catch (_) {}
  }
}

// ─── Exports públicos ────────────────────────────────────────────────────────

function printEntryTicket(vehicle) {
  const data = buildEntryTicket(vehicle);
  return sendRawToPrinter(PRINTER_NAME, data);
}

function printExitReceipt(vehicle, cpf) {
  const data = buildExitReceipt(vehicle, cpf || '');
  return sendRawToPrinter(PRINTER_NAME, data);
}

module.exports = { printEntryTicket, printExitReceipt };
