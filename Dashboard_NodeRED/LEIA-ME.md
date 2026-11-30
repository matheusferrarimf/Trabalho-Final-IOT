# Fluxos do Node-RED

Fluxos importáveis da dupla `1025897_36728` (turma `t27`). Visão geral do projeto no [README](../README.md) e guia de validação em [CHECKPOINT_2.md](../cp2-broker/CHECKPOINT_2.md).

| Arquivo | Uso |
|---|---|
| `node_red_ponte_hivemq.json` | **Checkpoint 3.** Ponte Mosquitto local → HiveMQ Cloud da turma (TLS 8883). Alimenta o painel final. |
| `node_red_checkpoint2.json` | **Checkpoint 2.** Painel local com um grupo por espécie e API HTTP. |
| `node_red_plantas_sem_alterar_ino.json` | Fluxo base usado por `scripts/gerar-fluxo-cp2.cjs` para gerar o `node_red_checkpoint2.json`. Não importar. |

Os dois primeiros são gerados pelos scripts em `scripts/`. Para alterar o código das funções, edite `cp2-broker/nodered/*.js` e rode o gerador correspondente na raiz:

```bash
node scripts/gerar-ponte-hivemq.cjs
node scripts/gerar-fluxo-cp2.cjs
node scripts/testar-cp2.cjs
```

## Pré-requisitos

- `docker compose up -d` em `cp2-broker/` (Mosquitto na porta 1883 e Node-RED em http://localhost:1880).
- No Node-RED, **Manage palette → Install → `node-red-dashboard`** (dashboard legado, rota `/ui`). O painel usa `ui_template`; não é um fluxo do FlowFuse Dashboard 2.0.

## Ponte para o HiveMQ Cloud (Checkpoint 3)

1. **Import → select a file → `node_red_ponte_hivemq.json`**.
2. Abra o nó de configuração **HiveMQ do professor (TLS)** e preencha **usuário e senha** na aba *Security*. As credenciais não fazem parte do JSON.
3. Confira que o TLS está ativo, com verificação do certificado do servidor.
4. **Deploy.** Os dois nós MQTT devem ficar *conectado*.

O nó de entrada assina `unidavi/iot/t27/1025897_36728/#` no Mosquitto local (`mosquitto:1883`, nome do contêiner). A função **Ajustar ao padrão do painel** (`cp2-broker/nodered/ponte-hivemq.js`):

- repassa só os tópicos da dupla e as variáveis de cada espécie (Araucária: temperatura, umidade-solo, aquecimento, irrigação; Grandiúva: luminosidade, umidade-solo, irrigação, sombreamento);
- renomeia `atuador/aquecedor` para `atuador/aquecimento`;
- descarta payloads que não são JSON válido e status diferente de `online`, `offline` ou vazio;
- publica atuadores e status como retidos (QoS 1) e sensores como não retidos (QoS 0).

Os Debug **Recebido da placa** e **Enviado ao HiveMQ** permitem comparar a entrada e a saída da ponte.

## Painel local e API (Checkpoint 2)

1. **Import → select a file → `node_red_checkpoint2.json`** e **Deploy**.
2. Abra http://localhost:1880/ui/. Há um grupo para cada espécie, com leituras, estado dos atuadores, status e tendências.

O fluxo vem configurado para o broker público `test.mosquitto.org:1883`, usado na entrega do Checkpoint 2. Para usar com o Mosquitto local da arquitetura final, altere o servidor do nó MQTT para `mosquitto` e a porta para `1883`.

### API HTTP (somente leitura)

| Endpoint | Resposta |
|---|---|
| `GET /api/plantas/atual` | Última telemetria, `online` e idade em segundos. HTTP 503 antes da primeira leitura. |
| `GET /api/plantas/historico?planta=Grandiuva&limite=20` | Amostras recentes (padrão 60, máximo 360). |

O histórico fica apenas na memória do Node-RED e é apagado ao reiniciar ou fazer deploy completo. O campo `recebidoEm` é o horário do Node-RED na chegada da mensagem, não um relógio do Arduino.

## Solução de problemas

- **Ponte não conecta ao HiveMQ:** confira usuário e senha, porta 8883 e TLS ativo.
- **Nada chega da placa:** confira no Monitor Serial (115200) `WiFi: CONECTADO` e `MQTT conectado`, e se o `MQTT_HOST` do sketch é o IPv4 do PC que roda o Mosquitto (não `127.0.0.1`). Rede Wi-Fi precisa ser 2,4 GHz.
- **Solo ou luminosidade aparecem como `—`:** sensor sem calibração. Use `SECO`/`MOLHADO` e `ESCURO`/`CLARO` no Serial.
- **Luminosidade da Araucária N/A:** esperado; o firmware publica `null`, pois a regra da Araucária não usa luminosidade.
- **Valores não mudam logo após trocar a espécie:** a publicação ocorre na troca e depois a cada 10 s.
