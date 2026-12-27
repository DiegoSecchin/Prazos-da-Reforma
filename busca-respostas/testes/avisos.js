// Uso: node busca-respostas/testes/avisos.js
const assert = require('node:assert/strict');
const fs = require('node:fs');
const motor = require('../motor.js');
const indice = require('../indice.json');
const busca = motor.criar(indice);
const guia = '/documentos-fiscais/erros-nfs-e/';
const html = fs.readFileSync(__dirname + '/../..' + guia + 'index.html', 'utf8');
const codigos = Array.from(html.matchAll(/class="aviso" id="(e\d{4}|sp-632)"/g), m => m[1]);
assert.ok(codigos.length > 0);
assert.deepEqual(Object.keys(indice.camposNfse).sort(), codigos.slice().sort());
for (const id of codigos) {
  const consulta = id === 'sp-632' ? 'erro 632 NFS-e São Paulo' : 'erro ' + id.toUpperCase();
  const {item} = busca.responder(consulta);
  assert.equal(motor.destino(item).href, guia + '#' + id);
  assert.ok(item.resposta.includes(indice.camposNfse[id]));
  assert.ok(html.includes(indice.camposNfse[id]));
}
for (const q of ['NF-e E0850', 'E0850 E0855', '632', 'NFS-e 632', 'E9999']) {
  assert.equal(busca.responder(q).item, null, q);
}
console.log(codigos.length + ' destinos de avisos conferidos e 5 casos sem associação indevida.');
