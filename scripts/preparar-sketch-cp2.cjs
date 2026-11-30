// A IDE Arduino compila todos os .ino da mesma pasta. Isola o firmware escolhido.
const fs = require('node:fs');
const path = require('node:path');
const raiz = path.resolve(__dirname, '..');
const destino = path.join(raiz, '.cp2-local/firmware/sketch_mega_mqtt_at');
fs.mkdirSync(destino, {recursive:true});
const arquivo = path.join(destino, 'sketch_mega_mqtt_at.ino');
fs.copyFileSync(path.join(raiz, 'Checkpoint 1 Copy/sketch_mega_mqtt_at.ino'), arquivo);
console.log('Abra na IDE Arduino: '+arquivo);
