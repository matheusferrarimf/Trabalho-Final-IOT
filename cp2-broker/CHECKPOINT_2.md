# Checkpoint 2 — dupla 1025897_36728

Referência: Escopo_Checkpoint_2_IoT (1).pdf, fornecido pelo usuário.
O firmware principal confirmado pela dupla é `../Checkpoint 1 Copy/sketch_mega_mqtt_at.ino`.
O script de preparação gera uma cópia isolada desse arquivo para abrir na IDE.

## Protocolo da turma

Broker final: `test.mosquitto.org:1883`, sem autenticação.
Prefixo da dupla: `unidavi/iot/t27/1025897_36728`.
Espécies: `araucaria` e `grandiuva`, sem acentos nos tópicos.
Node-RED local assina diretamente `unidavi/iot/t27/1025897_36728/#` no broker público.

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

Há um conjunto físico de sensores e LEDs, confirmado pela dupla. Três cliques em D30, dentro de 2 s, selecionam a espécie monitorada; as regras e pinos foram preservados.
Ao trocar, o firmware marca a espécie anterior offline, reconecta com a última vontade da nova espécie e solicita nova publicação. O grupo anterior conserva as últimas leituras e indica que está offline/não selecionado. Não são medições simultâneas de dois vasos.
O LCD do arquivo correto foi preservado: alterna páginas de leituras, atuadores e rede, mostrando a espécie selecionada. O aviso de envio por 1,5 s e a alternância automática entre espécies são pendências do escopo neste firmware; não foram incluídos na adaptação dos tópicos.

**Pendência de validação com o professor:** o escopo pede leituras de duas espécies e alternância no display. Confirmar a aceitação de um kit selecionável compartilhado. Para monitorar duas plantas simultaneamente, são necessários sensores independentes e uma revisão do firmware. Não registrar a espécie inativa como monitorada em tempo real.

## Executar e validar

1. Inicie `docker compose up -d` nesta pasta.
2. No Node-RED em `http://localhost:1880`, instale `node-red-dashboard` (legado, já utilizado neste projeto). O JSON usa `ui_template`/AngularJS; não é um fluxo FlowFuse Dashboard 2.0.
3. Importe `../UNIDAVI_IoT_API_Dashboard_NodeRED/node_red_checkpoint2.json`, substituindo o fluxo anterior com os mesmos IDs. Evite duas cópias com o mesmo CLIENT_ID e rotas HTTP.
4. Faça Deploy. Abra `http://localhost:1880/ui/`. Há um grupo por espécie e Debug habilitado.
5. Na raiz, execute `node scripts/preparar-sketch-cp2.cjs` e abra na IDE o `.ino` indicado, em `.cp2-local/firmware/sketch_mega_mqtt_at/`. Grave **o sketch atualizado** no Mega. Essa cópia fica isolada, pois `Checkpoint 1 Copy` também contém `sketch.ino`; a IDE não deve compilar os dois juntos. A fonte principal permanece em `Checkpoint 1 Copy/sketch_mega_mqtt_at.ino`: execute o script de preparação novamente após editá-la. Preserve o firmware AT do ESP8266.
6. Calibre solo (`SECO`/`MOLHADO`) e LDR (`ESCURO`/`CLARO`). Confira os tópicos no Serial e no Debug. O firmware antigo publica no tópico legado e não alimenta o fluxo CP2.
7. Teste `T=9`, `U=20`, `L=95`, `PLANTA` e `AUTO`. Confirme os LEDs e os JSONs; o dashboard observa os estados, não comanda saídas.
8. Desconecte a rede da placa: sensores, regras e LCD devem continuar. O broker publica `offline` após detectar a perda (não é instantâneo; keepalive de 30 s). O painel também marca atraso após 30 s sem sensores. Reconecte e verifique a recuperação automática e o reenvio dos estados retidos.

Endpoints preservados: `/api/plantas/atual` e `/api/plantas/historico?planta=Grandiuva&limite=20`. O histórico é apenas memória, não banco de dados.
Foram preservados os intervalos do arquivo correto: leitura a cada 2 s e publicação a cada 10 s, além de envio após troca de espécie e reconexão. **Conferir esse intervalo com os requisitos funcionais documentados no Checkpoint 1**, que não foram fornecidos. Rede/firmware AT podem aumentar o tempo efetivo entre ciclos: não há tarefa de rede independente, e chamadas AT/TCP podem bloquear até seus timeouts. A adaptação dos tópicos não comprova que os timeouts de conexão observados na placa foram resolvidos.

Para testar com broker local, altere `MQTT_HOST` para o IPv4 do PC acessível pela placa e, no nó MQTT do Node-RED em Docker, use `mosquitto:1883`. Na entrega final, restaure ambos para `test.mosquitto.org`. Não é necessária bridge.

Gerar o JSON após editar o normalizador ou gerador: `node scripts/gerar-fluxo-cp2.cjs` na raiz.
Verificar o contrato e o fluxo: `node scripts/testar-cp2.cjs`.

## Entrega no documento existente

Não criar outra Documentação do Projeto Final. Transpor os dados deste guia para o documento iniciado no CP1:

- Bloco 4: mensagens e intervalo reais; registrar LCD 16x2, kit compartilhado e demais substituições.
- Bloco 6: sensores → Mega/ESP8266 → broker público → Node-RED local; LCD diretamente no Mega.
- Bloco 8: tabela de tópicos, formatos, retidos, CLIENT_ID, LWT e reconexão.
- Bloco 9: evidências reais dos dois grupos, Debug, troca de espécie, LCD/publicação e funcionamento sem rede.
- Bloco 10: revisão da dupla indicada pelo professor, baseada na observação real, com ao menos uma sugestão técnica. Ainda não realizada por este código.

Anexar/linkar o `.ino` atualizado e o JSON CP2. Capturas, vídeo, avaliação por pares e validação física após regravar permanecem tarefas da dupla; não são substituídos por testes de software.
Ao terminar os testes, remover apenas os tópicos retidos desta dupla (`status` e `atuador/*` das duas espécies), publicando payload vazio retido em cada tópico. Não apagar dados de outras duplas.
