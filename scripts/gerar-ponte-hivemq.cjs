// Gera o fluxo da ponte Mosquitto local -> HiveMQ do professor.
// Uso, na raiz: node scripts/gerar-ponte-hivemq.cjs
// Usuário e senha NÃO vão no JSON: preencha no nó do broker depois de importar.
const fs = require('node:fs');
const path = require('node:path');
const raiz = path.resolve(__dirname, '..');
const PREFIXO = 'unidavi/iot/t27/1025897_36728';
const ABA = 'b0e1a5e7a0000001';

const fluxo = [
    {
        id: ABA, type: 'tab', label: 'Ponte HiveMQ - 1025897_36728', disabled: false,
        info: 'A placa publica no Mosquitto local (sem TLS). Este fluxo repassa ao HiveMQ Cloud do professor ' +
              '(TLS 8883), ajustando os tópicos ao padrão do painel. Preencher usuário e senha no nó do broker.'
    },
    {
        id: 'b0e1a5e7a0000002', type: 'mqtt in', z: ABA, name: 'Placa -> Mosquitto local',
        topic: PREFIXO + '/#', qos: '1', datatype: 'utf8', broker: 'b0e1a5e7a00000b1',
        nl: false, rap: true, rh: 0, inputs: 0, x: 170, y: 100,
        wires: [['b0e1a5e7a0000003', 'b0e1a5e7a0000005']]
    },
    {
        id: 'b0e1a5e7a0000003', type: 'function', z: ABA, name: 'Ajustar ao padrão do painel',
        func: fs.readFileSync(path.join(raiz, 'cp2-broker/nodered/ponte-hivemq.js'), 'utf8'),
        outputs: 1, timeout: 0, noerr: 0, initialize: '', finalize: '', libs: [], x: 430, y: 100,
        wires: [['b0e1a5e7a0000004', 'b0e1a5e7a0000006']]
    },
    {
        id: 'b0e1a5e7a0000004', type: 'mqtt out', z: ABA, name: 'HiveMQ do professor',
        topic: '', qos: '', retain: '', respTopic: '', contentType: '', userProps: '', correl: '', expiry: '',
        broker: 'b0e1a5e7a00000b2', x: 690, y: 100, wires: []
    },
    {
        id: 'b0e1a5e7a0000005', type: 'debug', z: ABA, name: 'Recebido da placa', active: false,
        tosidebar: true, console: false, tostatus: false, complete: 'true', targetType: 'full',
        statusVal: '', statusType: 'auto', x: 430, y: 160, wires: []
    },
    {
        id: 'b0e1a5e7a0000006', type: 'debug', z: ABA, name: 'Enviado ao HiveMQ', active: true,
        tosidebar: true, console: false, tostatus: true, complete: 'topic', targetType: 'msg',
        statusVal: 'topic', statusType: 'msg', x: 690, y: 160, wires: []
    },
    {
        id: 'b0e1a5e7a00000b1', type: 'mqtt-broker', name: 'Mosquitto local (placa)',
        broker: 'mosquitto', port: '1883', clientid: 't27-1025897_36728-ponte-local',
        autoConnect: true, usetls: false, protocolVersion: '4', keepalive: '60', cleansession: true,
        autoUnsubscribe: true, birthTopic: '', closeTopic: '', willTopic: ''
    },
    {
        id: 'b0e1a5e7a00000b2', type: 'mqtt-broker', name: 'HiveMQ do professor (TLS)',
        broker: 'a8bb7dc1940348a7939da47ef2447f98.s1.eu.hivemq.cloud', port: '8883',
        tls: 'b0e1a5e7a00000b3', clientid: 't27-1025897_36728-ponte-nodered',
        autoConnect: true, usetls: true, protocolVersion: '4', keepalive: '60', cleansession: true,
        autoUnsubscribe: true, birthTopic: '', closeTopic: '', willTopic: ''
    },
    {
        id: 'b0e1a5e7a00000b3', type: 'tls-config', name: 'HiveMQ - ISRG Root X1 (CA pública)',
        cert: '', key: '', ca: '', certname: '', keyname: '', caname: '',
        servername: 'a8bb7dc1940348a7939da47ef2447f98.s1.eu.hivemq.cloud', verifyservercert: true
    }
];

const saida = path.join(raiz, 'UNIDAVI_IoT_API_Dashboard_NodeRED', 'node_red_ponte_hivemq.json');
fs.writeFileSync(saida, JSON.stringify(fluxo, null, 2) + '\n');
console.log('Gerado:', path.relative(raiz, saida));
