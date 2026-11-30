// Ponte: Mosquitto local (placa, sem TLS) -> HiveMQ Cloud do professor (TLS 8883).
// A placa continua com o firmware atual; aqui o tópico é ajustado ao padrão do painel.
const PREFIXO = 'unidavi/iot/t27/1025897_36728';

// O que o painel do professor espera de cada espécie.
const PADRAO = {
    araucaria: { sensor: ['temperatura', 'umidade-solo'], atuador: ['aquecimento', 'irrigacao'] },
    grandiuva: { sensor: ['luminosidade', 'umidade-solo'], atuador: ['irrigacao', 'sombreamento'] }
};
// Nome publicado pelo firmware -> nome esperado pelo painel.
const RENOMEAR = { aquecedor: 'aquecimento' };

const topico = String(msg.topic || '');
if (!topico.startsWith(PREFIXO + '/')) return null;
const partes = topico.slice(PREFIXO.length + 1).split('/');   // especie / categoria [/ nome]
const especie = partes[0], categoria = partes[1];
const padrao = PADRAO[especie];
if (!padrao) return null;

const texto = Buffer.isBuffer(msg.payload) ? msg.payload.toString('utf8') : String(msg.payload);

if (categoria === 'status' && partes.length === 2) {
    // Payload vazio retido = limpeza do tópico; também é repassado.
    if (texto !== 'online' && texto !== 'offline' && texto !== '') return null;
    return { topic: `${PREFIXO}/${especie}/status`, payload: texto, retain: true, qos: 1 };
}

if ((categoria === 'sensor' || categoria === 'atuador') && partes.length === 3) {
    const nome = RENOMEAR[partes[2]] || partes[2];
    if (!padrao[categoria].includes(nome)) return null;      // ex.: temperatura da Grandiúva
    if (texto !== '') {
        try { JSON.parse(texto); } catch (e) { node.warn('JSON inválido em ' + topico); return null; }
    }
    return {
        topic: `${PREFIXO}/${especie}/${categoria}/${nome}`,
        payload: texto,
        retain: categoria === 'atuador',                      // atuador retido, sensor não (igual ao CP2)
        qos: categoria === 'atuador' ? 1 : 0
    };
}

return null;
