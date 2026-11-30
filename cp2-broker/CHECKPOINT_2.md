# Checkpoint 2: dupla 1025897_36728

Referência: escopo do Checkpoint 2 da disciplina.
O firmware principal é `../Checkpoint 1 Copy/sketch_mega_mqtt_at.ino`.
O script de preparação gera uma cópia isolada desse arquivo para abrir na IDE.

## Protocolo da turma

Broker final: `test.mosquitto.org:1883`, sem autenticação.
Prefixo da dupla: `unidavi/iot/t27/1025897_36728`.
Espécies: `araucaria` e `grandiuva`, sem acentos nos tópicos.
No Checkpoint 2, o Node-RED local assinava `unidavi/iot/t27/1025897_36728/#` diretamente no broker público.

> **Checkpoint 3:** a arquitetura final usa o Mosquitto local (Docker) e uma ponte no Node-RED para o HiveMQ Cloud da turma, com TLS e autenticação. Veja o [README](../README.md) e o [LEIA-ME dos fluxos](../Dashboard_NodeRED/LEIA-ME.md).

Substitua `{especie}` por uma das espécies:

| Tópico após o prefixo | Payload | Retida | Envio |
|---|---|---|---|
| `/{especie}/sensor/temperatura` | `{"valor":24.8,"unidade":"C"}` | Não | A cada 10 s |
| `/{especie}/sensor/umidade-solo` | `{"valor":32.5,"unidade":"%"}` | Não | A cada 10 s |
| `/{especie}/sensor/luminosidade` | `{"valor":96.0,"unidade":"%"}` | Não | A cada 10 s |
| `/{especie}/atuador/aquecedor` | `{"estado":"ligado"}` ou `{"estado":"desligado"}` | Sim | Mudança e reconexão |
| `/{especie}/atuador/irrigacao` | Mesmo formato | Sim | Mudança e reconexão |
| `/{especie}/atuador/sombreamento` | Mesmo formato | Sim | Mudança e reconexão |
| `/{especie}/status` | `online` ou `offline` (texto) | Sim | Conexão/ciclo, troca e última vontade |

Sensores inválidos/não calibrados enviam `valor: null`. Luminosidade da Araucária também é `null`, por não se aplicar à regra atual. A unidade `C` significa graus Celsius e aparece como °C no painel.
O exemplo de status do escopo termina em `/status`, sem um segmento adicional de nome; essa é a forma implementada.
Sensores usam QoS 0 (PubSubClient); não existe garantia de entrega durante quedas. A última vontade é retida e usa QoS 1.
Os CLIENT_ID incluem turma, matrículas, espécie e identificação do equipamento. Se houver outra placa da dupla, altere o sufixo `mega01`.

## Kit compartilhado

Há um único conjunto físico de sensores e LEDs. Três cliques em D30, dentro de 2 s, selecionam a espécie monitorada; as regras e pinos foram preservados.
Ao trocar, o firmware marca a espécie anterior offline, reconecta com a última vontade da nova espécie e solicita nova publicação. O grupo anterior conserva as últimas leituras e indica que está offline/não selecionado. Não são medições simultâneas de dois vasos.
O LCD alterna páginas de leituras, atuadores e rede, mostrando a espécie selecionada. O aviso de envio por 1,5 s e a alternância automática entre espécies no display não foram implementados.

**Limitação do kit compartilhado:** as duas espécies são monitoradas alternadamente, não ao mesmo tempo. Para monitorar duas plantas simultaneamente seriam necessários sensores independentes e uma revisão do firmware. A espécie inativa não é monitorada em tempo real.

## Executar e validar

1. Inicie `docker compose up -d` nesta pasta.
2. No Node-RED em `http://localhost:1880`, instale `node-red-dashboard` (legado, já utilizado neste projeto). O JSON usa `ui_template`/AngularJS; não é um fluxo FlowFuse Dashboard 2.0.
3. Importe `../Dashboard_NodeRED/node_red_checkpoint2.json`, substituindo o fluxo anterior com os mesmos IDs. Evite duas cópias com o mesmo CLIENT_ID e rotas HTTP.
4. Faça Deploy. Abra `http://localhost:1880/ui/`. Há um grupo por espécie e Debug habilitado.
5. Na raiz, execute `node scripts/preparar-sketch-cp2.cjs` e abra na IDE o `.ino` indicado, em `.cp2-local/firmware/sketch_mega_mqtt_at/`. Grave **o sketch atualizado** no Mega. Essa cópia fica isolada, pois `Checkpoint 1 Copy` também contém `sketch.ino`; a IDE não deve compilar os dois juntos. A fonte principal permanece em `Checkpoint 1 Copy/sketch_mega_mqtt_at.ino`: execute o script de preparação novamente após editá-la. Preserve o firmware AT do ESP8266.
6. Calibre solo (`SECO`/`MOLHADO`) e LDR (`ESCURO`/`CLARO`). Confira os tópicos no Serial e no Debug. O firmware antigo publica no tópico legado e não alimenta o fluxo CP2.
7. Teste `T=9`, `U=20`, `L=95`, `PLANTA` e `AUTO`. Confirme os LEDs e os JSONs; o dashboard observa os estados, não comanda saídas.
8. Desconecte a rede da placa: sensores, regras e LCD devem continuar. O broker publica `offline` após detectar a perda (não é instantâneo; keepalive de 30 s). O painel também marca atraso após 30 s sem sensores. Reconecte e verifique a recuperação automática e o reenvio dos estados retidos.

Endpoints preservados: `/api/plantas/atual` e `/api/plantas/historico?planta=Grandiuva&limite=20`. O histórico é apenas memória, não banco de dados.
Intervalos: leitura a cada 2 s (RNF02) e publicação a cada 10 s, além de envio após troca de espécie e reconexão. Rede e firmware AT podem aumentar o tempo efetivo entre ciclos: não há tarefa de rede independente, e chamadas AT/TCP podem bloquear até seus timeouts.

Para testar com broker local, altere `MQTT_HOST` para o IPv4 do PC acessível pela placa e, no nó MQTT do Node-RED em Docker, use `mosquitto:1883`. Na entrega final, restaure ambos para `test.mosquitto.org`. Não é necessária bridge.

Gerar o JSON após editar o normalizador ou gerador: `node scripts/gerar-fluxo-cp2.cjs` na raiz.
Verificar o contrato e o fluxo: `node scripts/testar-cp2.cjs`.

## Entrega

A documentação do projeto (CP1 a CP3) está em `../Documentacao_IoT_Araucaria_Grandiuva_Arduino_meu.docx`. As capturas e o vídeo do painel estão em `../Evidencias/`.

Ao terminar os testes, remover apenas os tópicos retidos desta dupla (`status` e `atuador/*` das duas espécies), publicando payload vazio retido em cada tópico. Não apagar dados de outras duplas.
