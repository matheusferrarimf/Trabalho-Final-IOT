// Corpo do Function node; incorporado no JSON por scripts/gerar-fluxo-cp2.cjs.
const prefixo = 'unidavi/iot/t27/1025897_36728/';
if (typeof msg.topic !== 'string' || !msg.topic.startsWith(prefixo)) return null;
const partes = msg.topic.slice(prefixo.length).split('/');
const especie = partes[0];
if (!['araucaria', 'grandiuva'].includes(especie)) return null;
const tipo = partes[1], nome = partes[2];
let entrada = Buffer.isBuffer(msg.payload) ? msg.payload.toString() : msg.payload;
const especies = flow.get('plantasPorEspecie') || {};
const anterior = especies[especie];
const atual = anterior ? { ...anterior } : {
    planta: especie === 'araucaria' ? 'Araucaria' : 'Grandiuva',
    temperatura: null, umidadeSolo: null, luminosidade: null,
    soloValido: false, luzValida: false,
    aquecedor: null, bomba: null, sombreamento: null,
    limiarSolo: especie === 'araucaria' ? 35 : 30,
    limiarTemperatura: 10, limiarLuminosidade: 90,
    mqttOnline: null, recebidoEm: null, origem: 'mqtt'
};
const sensores = {
    temperatura: { campo: 'temperatura', unidade: 'C', min: -40, max: 80 },
    'umidade-solo': { campo: 'umidadeSolo', unidade: '%', min: 0, max: 100 },
    luminosidade: { campo: 'luminosidade', unidade: '%', min: 0, max: 100 }
};
let amostra = false;
try {
    if (tipo === 'status' && partes.length === 2) {
        if (entrada !== 'online' && entrada !== 'offline') throw Error('Status invalido');
        atual.mqttOnline = entrada === 'online';
        atual.statusRecebidoEm = new Date().toISOString();
    } else if (partes.length === 3 && (tipo === 'sensor' || tipo === 'atuador')) {
        if (typeof entrada === 'string') entrada = JSON.parse(entrada);
        if (!entrada || typeof entrada !== 'object' || Array.isArray(entrada)) throw Error('JSON invalido');
        if (tipo === 'sensor') {
            const sensor = sensores[nome];
            if (!sensor) throw Error('Sensor desconhecido');
            if (entrada.unidade !== sensor.unidade) throw Error('Unidade invalida');
            const valor = entrada.valor;
            if (valor !== null && (typeof valor !== 'number' || !Number.isFinite(valor) ||
                valor < sensor.min || valor > sensor.max)) throw Error('Valor invalido');
            atual[sensor.campo] = valor;
            if (nome === 'umidade-solo') atual.soloValido = valor !== null;
            if (nome === 'luminosidade') {
                atual.luzValida = especie === 'grandiuva' && valor !== null;
                if (!atual.luzValida) atual.luminosidade = null;
            }
            // Somente sensores novos comprovam atualizacao. Retidos nunca renovam a idade.
            if (!msg.retain) {
                atual.recebidoEm = new Date().toISOString();
                amostra = nome === 'luminosidade'; // ultimo sensor do ciclo do firmware
            }
        } else {
            const campo = { aquecedor: 'aquecedor', irrigacao: 'bomba', sombreamento: 'sombreamento' }[nome];
            if (!campo || !['ligado', 'desligado'].includes(entrada.estado)) throw Error('Atuador invalido');
            atual[campo] = entrada.estado === 'ligado';
        }
    } else throw Error('Topico fora do contrato');
} catch (erro) {
    node.warn('Mensagem descartada: ' + erro.message);
    return null;
}
especies[especie] = atual;
flow.set('plantasPorEspecie', especies);
let historico = flow.get('plantasHistorico') || [];
if (amostra) {
    historico = [...historico, { ...atual }].slice(-360);
    flow.set('plantasHistorico', historico);
}
// Status/atuadores retidos de outra especie nao mudam a ultima leitura da API.
const ultima = flow.get('plantasAtual');
if (tipo === 'sensor' && !msg.retain || ultima && ultima.planta === atual.planta) {
    flow.set('plantasAtual', atual);
}
msg.payload = { atual, historico: historico.filter(d => d.planta === atual.planta).slice(-50) };
return msg;
