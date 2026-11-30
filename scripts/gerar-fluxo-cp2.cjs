const fs = require('node:fs');
const path = require('node:path');
const raiz = path.resolve(__dirname, '..');
const pasta = path.join(raiz, 'UNIDAVI_IoT_API_Dashboard_NodeRED');
let fluxo = JSON.parse(fs.readFileSync(path.join(pasta, 'node_red_plantas_sem_alterar_ino.json'), 'utf8'));
fluxo = fluxo.filter(n => !['7f2026000000000c', '7f2026000000000d'].includes(n.id));
const porId = id => fluxo.find(n => n.id === id);
porId('e0261109a1000001').label = 'UNIDAVI CP2 - 1025897_36728';
porId('e0261109a1000001').info = 'Checkpoint 2: broker publico direto, sensores por topico, atuadores retidos e LWT. Dashboard legado /ui.';
const mqtt = fluxo.find(n => n.type === 'mqtt in');
mqtt.topic = 'unidavi/iot/t27/1025897_36728/#';
mqtt.datatype = 'utf8';
const broker = fluxo.find(n => n.type === 'mqtt-broker');
broker.broker = 'test.mosquitto.org';
broker.name = 'CP2 - broker publico';
broker.clientid = 't27-1025897_36728-araucaria-grandiuva-nodered01';
const normalizador = porId('7f20260000000002');
normalizador.name = 'CP2 - validar e separar especies';
normalizador.func = fs.readFileSync(path.join(raiz, 'cp2-broker/nodered/normalizar-cp2.js'), 'utf8');
normalizador.wires[0] = ['cp2-router-especies', '7f2026000000000e'];
const recarregar = porId('7f20260000000004');
recarregar.func = `const especies = flow.get('plantasPorEspecie') || {};
const historico = flow.get('plantasHistorico') || [];
return [Object.values(especies).map(atual => ({payload: {atual, historico: historico.filter(d => d.planta === atual.planta).slice(-50)}}))];`;
recarregar.wires = [['cp2-router-especies']];
const template = fluxo.find(n => n.type === 'ui_template');
template.format = template.format
    .replace('PLANTA SELECIONADA NO ARDUINO', 'ESPECIE DESTE GRUPO')
    .replace('A seleção ocorre no botão físico D30 (3 cliques em 2 segundos).',
        'Kit compartilhado: o botão D30 seleciona a espécie. O outro grupo mantém a última leitura, sem atualização.')
    .replace("!atual ? '—' : atual.aquecedor", "!atual || atual.aquecedor === null ? '—' : atual.aquecedor")
    .replace("!atual ? '—' : atual.bomba", "!atual || atual.bomba === null ? '—' : atual.bomba")
    .replace("!atual ? '—' : atual.sombreamento", "!atual || atual.sombreamento === null ? '—' : atual.sombreamento")
    .replace("!atual ? 'Aguardando dados' : !isFinite(idadeMs) || idadeMs > 30000 ? 'Sem atualização' : atual.origem === 'simulacao' ? 'Simulação' : 'Atualizando'",
        "!atual || !atual.recebidoEm ? 'Aguardando dados' : atual.mqttOnline === false ? 'Offline / não selecionada' : !isFinite(idadeMs) || idadeMs > 30000 ? 'Sem atualização' : 'Atualizando'")
    .replace("status === 'Sem atualização'", "status === 'Sem atualização' || status === 'Offline / não selecionada'");
template.name = 'CP2 - Araucaria';
template.format = template.format.replaceAll('unidavi-legado', 'unidavi-cp2-araucaria');
const grupo = fluxo.find(n => n.type === 'ui_group');
grupo.name = 'Araucária - kit compartilhado';
grupo.disp = true;
const grupo2 = {...grupo, id:'cp2-grupo-grandiuva', name:'Grandiúva - kit compartilhado', order:2};
const template2 = {...template, id:'cp2-ui-grandiuva', group:grupo2.id, name:'CP2 - Grandiuva',
    format:template.format.replaceAll('unidavi-cp2-araucaria','unidavi-cp2-grandiuva'), y:260};
fluxo.push(grupo2, template2, {id:'cp2-router-especies', type:'function', z:normalizador.z,
    name:'Um grupo por especie', outputs:2, x:780, y:180,
    func:"const p = msg.payload && msg.payload.atual; if (!p) return null; return p.planta === 'Araucaria' ? [msg, null] : p.planta === 'Grandiuva' ? [null, msg] : null;",
    wires:[[template.id],[template2.id]]});
const debug = fluxo.find(n => n.type === 'debug');
debug.active = true;
debug.name = 'CP2 - mensagens recebidas';
debug.complete = 'true';
const api = porId('7f20260000000007');
api.func = api.func.replace('idade >= 0 && idade <= 30000', 'atual.mqttOnline === true && Number.isFinite(idade) && idade >= 0 && idade <= 30000')
    .replace('Aguardando primeira mensagem MQTT ou simulacao.', 'Aguardando sensores do firmware Checkpoint 2.');
for (const n of fluxo.filter(n => n.type === 'comment')) {
    if (n.id === '7f20260000000013') {
        n.name = 'CP2: test.mosquitto.org / unidavi/iot/t27/1025897_36728/#';
        n.info = 'Assinatura direta do broker online. Um conjunto de sensores seleciona a especie pelo botao. Status offline tambem indica especie nao selecionada.';
    }
    if (n.id === '7f20260000000015') {
        n.name = 'Validar mensagens reais no Debug; nao ha injects de simulacao';
        n.info = 'Teste com o firmware atualizado. Leia cp2-broker/CHECKPOINT_2.md.';
    }
}
fs.writeFileSync(path.join(pasta, 'node_red_checkpoint2.json'), JSON.stringify(fluxo,null,2)+'\n');
console.log('Gerado node_red_checkpoint2.json ('+fluxo.length+' nos).');
