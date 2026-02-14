const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, '../data/players.json');

// Garante que o arquivo existe
if (!fs.existsSync(DATA_FILE)) {
    // Tenta criar o diretório pai caso não exista
    const dir = path.dirname(DATA_FILE);
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, '{}');
}

function carregarDados() {
    try {
        const data = fs.readFileSync(DATA_FILE);
        return JSON.parse(data);
    } catch (error) {
        console.error("Erro ao ler banco de dados:", error);
        return {};
    }
}

function salvarDados(dados) {
    try {
        fs.writeFileSync(DATA_FILE, JSON.stringify(dados, null, 2));
    } catch (error) {
        console.error("Erro ao salvar banco de dados:", error);
    }
}

function verificarGiro(usuario) {
    const dados = carregarDados();
    if (!dados[usuario]) {
        dados[usuario] = { giros: 0, premios: [] };
    }
    return dados[usuario];
}

function registrarGiro(usuario, premio) {
    const dados = carregarDados();
    if (!dados[usuario]) {
        dados[usuario] = { giros: 0, premios: [] };
    }

    if (dados[usuario].giros >= 100) {
        return false; // Limite atingido
    }

    dados[usuario].giros += 1;
    dados[usuario].premios.push({
        item: premio,
        data: new Date().toISOString()
    });

    salvarDados(dados);
    return true; // Sucesso
}

module.exports = { verificarGiro, registrarGiro };
