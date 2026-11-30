# 🌲 Monitoramento IoT da Araucária e da Grandiúva

Projeto Final da disciplina de **Internet das Coisas (UNIDAVI)**, turma `t27`, dupla `1025897_36728`.

Sistema embarcado com **Arduino Mega 2560 WiFi R3 + ESP8266 (firmware AT)** que monitora o cenário de duas espécies nativas do Alto Vale do Itajaí, aplica as regras de controle na própria placa e envia os dados por **MQTT** para o **Node-RED** e para o painel da turma no **HiveMQ Cloud**.

| Espécie | Sensores | Regras |
|---|---|---|
| **Araucária / Pinheiro-brasileiro** (*Araucaria angustifolia*) | Temperatura (DHT22) e umidade do solo | Aquecimento se T < 10 °C; irrigação se umidade < 35 % |
| **Grandiúva** (*Trema micrantha*) | Luminosidade (LDR) e umidade do solo | Irrigação se umidade < 30 %; sombreamento leve se luminosidade > 90 % |

As regras são independentes. Valores iguais ao limiar mantêm a saída desligada. Os atuadores são representados por **LEDs**.

![Arduino](https://img.shields.io/badge/Arduino-Mega%202560-00979D?logo=arduino&logoColor=white)
![MQTT](https://img.shields.io/badge/MQTT-Mosquitto%20%2B%20HiveMQ-660066?logo=mqtt&logoColor=white)
![Node-RED](https://img.shields.io/badge/Node--RED-dashboard-8F0000?logo=nodered&logoColor=white)

---

## 📑 Sumário

- [Arquitetura](#-arquitetura)
- [Hardware e ligações](#-hardware-e-ligações)
- [Tópicos MQTT](#-tópicos-mqtt)
- [Segurança](#-segurança)
- [Como executar](#️-como-executar)
- [Comandos pelo Monitor Serial](#-comandos-pelo-monitor-serial)
- [Estrutura do repositório](#-estrutura-do-repositório)
- [Checkpoints](#️-checkpoints)
- [Autores](#-autores)

---

## 🧭 Arquitetura

```text
DHT22 (D28) ──┐
Solo  (A15) ──┼─> Arduino Mega ──(Serial3, AT)──> ESP8266 ── Wi-Fi ──> Mosquitto local (Docker, 1883)
LDR   (A14) ──┘     │                                                         │
                    ├─ regras de controle e LEDs (D22, D24, D26)              ▼
                    └─ LCD 16x2                                     Node-RED (Docker)
                                                                     ├─ ponte: filtra e ajusta tópicos
                                                                     │     └─ TLS 8883 ─> HiveMQ Cloud ─> painel da turma
                                                                     └─ painel local + API HTTP
```

- O Mega lê os sensores a cada **2 s**, aplica as regras e aciona os LEDs. A decisão é **local**: sem rede, o controle e o LCD continuam funcionando.
- A publicação MQTT ocorre a cada **10 s**, logo após uma troca de espécie e após reconexão.
- **Kit compartilhado:** há um único conjunto de sensores. Três cliques no botão **D30** (em até 2 s) alternam a espécie monitorada. A espécie não selecionada fica marcada como offline/inativa com as últimas leituras; não há medição simultânea das duas plantas.

## 🔧 Hardware e ligações

| Componente | Pino no Mega |
|---|---|
| DHT22 (temperatura) | D28 |
| Sensor capacitivo de umidade do solo | A15 |
| LDR (luminosidade) | A14 |
| Botão de seleção da espécie (para o GND) | D30 |
| LED aquecimento | D22 |
| LED irrigação (usado pela espécie selecionada) | D24 |
| LED sombreamento | D26 |
| LCD 16x2 (4 bits): RS, E, D4, D5, D6, D7 | D32, D34, D36, D38, D40, D42 |
| ESP8266 (firmware AT) | Serial3 |

O LCD alterna as páginas de leituras, atuadores e rede, mostrando a espécie selecionada.

## 📡 Tópicos MQTT

Prefixo: `unidavi/iot/t27/1025897_36728`. `{especie}` é `araucaria` ou `grandiuva`.

| Tópico | Payload | Retido | QoS |
|---|---|---|---|
| `/{especie}/sensor/temperatura` | `{"valor":24.8,"unidade":"C"}` | Não | 0 |
| `/{especie}/sensor/umidade-solo` | `{"valor":32.5,"unidade":"%"}` | Não | 0 |
| `/{especie}/sensor/luminosidade` | `{"valor":96.0,"unidade":"%"}` | Não | 0 |
| `/{especie}/atuador/aquecedor`, `irrigacao`, `sombreamento` | `{"estado":"ligado"}` ou `{"estado":"desligado"}` | Sim | 0 |
| `/{especie}/status` | `online` / `offline` (texto) | Sim | 0; última vontade com QoS 1 |

Sensor inválido ou sem calibração envia `"valor": null`. Na ponte para o HiveMQ, `aquecedor` é renomeado para `aquecimento` (padrão do painel da turma) e só são repassadas as variáveis de cada espécie.

## 🔒 Segurança

- **Node-RED → HiveMQ Cloud:** MQTT sobre **TLS (porta 8883)**, com verificação do certificado do servidor (CA ISRG Root X1 e SNI) e **autenticação por usuário e senha**. As credenciais ficam apenas no Node-RED e não são exportadas no JSON do fluxo.
- **Filtro na ponte:** só passam tópicos do prefixo da dupla, variáveis previstas para cada espécie e payloads JSON válidos.
- **Credenciais locais:** Wi-Fi e senhas não são versionadas (`segredos.local.h` e `*.local.h` estão no `.gitignore`; o sketch traz apenas placeholders).
- **Limitação:** o trecho placa → Mosquitto local usa MQTT sem TLS e sem autenticação, restrito à rede do laboratório, porque o ESP8266 em firmware AT não oferece TLS de forma prática.

## ▶️ Como executar

### 1. Broker e Node-RED

```bash
cd cp2-broker
docker compose up -d
```

Sobe o **Mosquitto** (porta 1883) e o **Node-RED** (http://localhost:1880).

### 2. Fluxos do Node-RED

No Node-RED, instale `node-red-dashboard` (Manage palette) e importe os fluxos de `Dashboard_NodeRED/` (veja o [LEIA-ME](Dashboard_NodeRED/LEIA-ME.md)):

- `node_red_ponte_hivemq.json`: ponte Mosquitto local → HiveMQ Cloud. Após importar, preencha **usuário e senha** no nó do broker HiveMQ.
- `node_red_checkpoint2.json`: painel local por espécie (http://localhost:1880/ui/) e API HTTP.

### 3. Firmware

1. Na raiz, execute `node scripts/preparar-sketch-cp2.cjs`. Ele copia o firmware para `.cp2-local/`, pois a IDE Arduino compila todos os `.ino` da mesma pasta.
2. Abra o arquivo indicado na IDE Arduino e preencha `WIFI_SSID`, `WIFI_SENHA` e `MQTT_HOST` (IPv4 do PC que roda o Mosquitto). **Não faça commit desses valores.**
3. Instale as bibliotecas **DHT sensor library**, **WiFiEspAT** e **PubSubClient**.
4. Selecione *Arduino Mega 2560*, compile e grave. Não é necessário regravar o ESP8266.
5. Abra o Monitor Serial em **115200 baud** ("Nova linha") e calibre os sensores (abaixo).

### 4. Testes do fluxo (sem a placa)

```bash
node scripts/testar-cp2.cjs
```

Valida o contrato MQTT, a separação por espécie, retidos, LWT e a API do fluxo local.

## 🧪 Comandos pelo Monitor Serial

| Comando | Efeito |
|---|---|
| `SECO` / `MOLHADO` | Calibra o sensor de solo (salvo na EEPROM) |
| `ESCURO` / `CLARO` | Calibra o LDR (salvo na EEPROM) |
| `LIMPAR` | Apaga a calibração salva |
| `T=9`, `U=20`, `L=95` | Força temperatura, umidade e luminosidade para teste |
| `PLANTA` | Alterna a espécie (mesmo efeito do triplo clique) |
| `AUTO` | Volta às leituras reais dos sensores |

## 📁 Estrutura do repositório

```
.
├── Checkpoint 1 Copy/
│   ├── sketch_mega_mqtt_at.ino   # Firmware final (Mega + ESP8266, MQTT, LCD)
│   ├── sketch.ino                # Versão inicial de simulação do CP1 (ESP32 no Wokwi)
│   ├── diagram.json              # Circuito da simulação no Wokwi
│   ├── libraries.txt             # Bibliotecas da simulação
│   └── wokwi-project.txt         # Link do projeto no Wokwi
├── cp2-broker/
│   ├── docker-compose.yaml       # Mosquitto + Node-RED
│   ├── mosquitto/config/         # Configuração do Mosquitto local
│   ├── nodered/                  # Código das funções do Node-RED (normalizador e ponte)
│   └── CHECKPOINT_2.md           # Guia de execução e validação
├── Dashboard_NodeRED/            # Fluxos importáveis do Node-RED
├── scripts/                      # Geração dos fluxos, preparação do sketch e testes
├── Evidencias/                   # Capturas e vídeo do painel da turma
└── Documentacao_IoT_Araucaria_Grandiuva_Arduino_meu.docx   # Documentação do projeto (CP1 a CP3)
```

## 🗺️ Checkpoints

- [x] **Checkpoint 1:** leitura dos sensores, regras de controle e acionamento dos LEDs
- [x] **Checkpoint 2:** Wi-Fi, MQTT com tópicos por espécie, retidos, LWT e dashboard inicial no Node-RED
- [x] **Checkpoint 3:** ponte com TLS e autenticação para o HiveMQ Cloud e painel final da turma

## 👥 Autores

- **Sofya Bruzadelli Borges Seidler de Andrade**
- **Matheus Ferrari dos Santos**

UNIDAVI, Internet das Coisas
