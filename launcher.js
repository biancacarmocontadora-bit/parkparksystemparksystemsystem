const { spawn } = require('child_process');
const path = require('path');
const { exec } = require('child_process');

const BASE = __dirname;
const NODE = process.execPath;

console.log('');
console.log('==========================================');
console.log('  PARKSYSTEM - Iniciando...');
console.log('  NAO FECHE ESTA JANELA!');
console.log('==========================================');
console.log('');

function iniciar(nome, pasta, script) {
  const proc = spawn(NODE, [script], {
    cwd: pasta,
    stdio: 'inherit',
    windowsHide: false
  });

  proc.on('exit', function(codigo) {
    console.log('[' + nome + '] Encerrou. Reiniciando em 3 segundos...');
    setTimeout(function() {
      iniciar(nome, pasta, script);
    }, 3000);
  });

  proc.on('error', function(err) {
    console.log('[' + nome + '] Erro: ' + err.message + '. Reiniciando em 3 segundos...');
    setTimeout(function() {
      iniciar(nome, pasta, script);
    }, 3000);
  });

  return proc;
}

// Inicia o Backend primeiro
iniciar('Backend', path.join(BASE, 'backend'), 'src/app.js');

// Aguarda 4 segundos e inicia o Frontend
setTimeout(function() {
  iniciar('Frontend', path.join(BASE, 'frontend'), 'node_modules/vite/bin/vite.js');
}, 4000);

// Aguarda 13 segundos e abre o navegador
setTimeout(function() {
  exec('start http://localhost:5173');
  console.log('');
  console.log('==========================================');
  console.log('  SISTEMA LIGADO!');
  console.log('  Acesse: http://localhost:5173');
  console.log('  NAO FECHE ESTA JANELA!');
  console.log('==========================================');
  console.log('');
}, 13000);
