const { Client, LocalAuth, MessageMedia } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const { generateResponse, generateIllustration } = require('./src/rpgService');
const fs = require('fs');
require('dotenv').config();

const client = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: {
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    }
});

// Armazena histórico da conversa em memória (Map: chatId -> array de mensagens)
const histories = new Map();

// Persistência de Contexto (JSON)
const CONTEXT_FILE = './contexts.json';

function loadContexts() {
    try {
        if (fs.existsSync(CONTEXT_FILE)) {
            const data = fs.readFileSync(CONTEXT_FILE, 'utf8');
            const obj = JSON.parse(data);
            global.customContexts = new Map(Object.entries(obj));
            console.log('✅ Contextos de treinamento carregados.');
        } else {
            global.customContexts = new Map();
        }
    } catch (e) {
        console.error('Erro ao carregar contextos:', e);
        global.customContexts = new Map();
    }
}

function saveContexts() {
    try {
        const obj = Object.fromEntries(global.customContexts);
        fs.writeFileSync(CONTEXT_FILE, JSON.stringify(obj, null, 2));
    } catch (e) {
        console.error('Erro ao salvar contextos:', e);
    }
}

client.on('qr', (qr) => {
    qrcode.generate(qr, { small: true });
    console.log('\n🔗 Escaneie o QR Code acima com seu WhatsApp para conectar o Mestre das Sombras!\n');
});

client.on('ready', () => {
    loadContexts(); // Carrega contextos salvos
    console.log('\n✅ GANDALF (MESTRE DAS SOMBRAS) ESTÁ ONLINE!');
    console.log('🏰 Aguardando comandos no grupo...\n');
    console.log('--- READY ---');
});

client.on('message', async msg => {
    const chat = await msg.getChat();
    const command = msg.body.trim().toLowerCase();

    // Log para ver se o bot está recebendo as mensagens
    console.log(`📩 Mensagem recebida em [${chat.name || msg.from}]: ${msg.body}`);

    // === COMANDOS DE DIAGNÓSTICO (Funcionam sempre no grupo) ===

    if (command === '!id') {
        const chatId = chat.id._serialized;
        console.log(`📍 Solicitação de ID recebida de: ${chatId}`);
        // Usa client.sendMessage para maior confiabilidade
        await client.sendMessage(msg.from, `📍 **Identificador deste chat:**\n\`${chatId}\`\n\nCopie este código e cole no seu arquivo .env em WHATSAPP_GROUP_ID.`);
        return;
    }

    // === FILTRO DE GRUPO ===

    const TARGET_GROUP_IDS = (process.env.WHATSAPP_GROUP_ID || '').split(',').map(id => id.trim()).filter(id => id.length > 0);

    // Se o grupo não estiver configurado no .env, avisa no console
    if (chat.isGroup && TARGET_GROUP_IDS.length === 0) {
        console.log(`\n📢 Grupo detectado: "${chat.name}" (ID: ${chat.id._serialized})`);
        console.log(`⚠️ O bot ainda não está configurado. Use '!id' para pegar o código e configure o .env.\n`);
        // Não retorna aqui para permitir o comando !id funcionar acima, mas impede o resto
        if (command !== '!id') return;
    }

    // Se temos grupos configurados, ignoramos mensagens de fora deles
    if (TARGET_GROUP_IDS.length > 0 && !TARGET_GROUP_IDS.includes(msg.from)) {
        // Ignora silenciosamente
        return;
    }

    // Se não temos grupo alvo nenhum, não processamos nada além do !id
    if (TARGET_GROUP_IDS.length === 0) return;

    // === CONTROLE DE SESSÃO ===
    // ... (Map setup remains same)
    if (!global.activeSessions) global.activeSessions = new Map();
    if (!global.sessionModes) global.sessionModes = new Map();
    if (!global.awaitingModeSelection) global.awaitingModeSelection = new Map();
    if (!global.awaitingCharacterDescription) global.awaitingCharacterDescription = new Map();
    if (!global.customContexts) global.customContexts = new Map();
    if (!global.awaitingTrainingChoice) global.awaitingTrainingChoice = new Map();
    if (!global.personaActive) global.personaActive = new Map();

    const isSessionActive = global.activeSessions.get(msg.from) || false;
    const isAwaitingMode = global.awaitingModeSelection.get(msg.from) || false;
    const isAwaitingCharDesc = global.awaitingCharacterDescription.get(msg.from) || false;
    const isAwaitingTrainingChoice = global.awaitingTrainingChoice.get(msg.from) || false;
    const isPersonaActive = global.personaActive.get(msg.from) || false;

    /* === PERSONA GANDALF DESATIVADA (A pedido do usuário) ===
    // === ATIVAÇÃO DA PERSONA ===
    if (msg.body.toLowerCase().trim().includes("bom dia meus amigos")) {
        global.personaActive.set(msg.from, true);
        console.log(`🎮 GANDALF ATIVADO no chat: ${msg.from}`);
        await client.sendMessage(msg.from, "Bom dia! Gandalf na área! Tudo certo por aí? Bora jogar alguma coisa ou só resenhar? =o");
        return;
    }

    // === INTERAÇÃO COM A PERSONA (QUANDO MENCIONADO OU RESPONDIDO) ===
    if (isPersonaActive) {
        const mentions = await msg.getMentions();
        const isMentioned = mentions.some(contact => contact.isMe);
        
        // Verifica se a mensagem é uma resposta (quoted message) ao próprio bot
        let isReplyToMe = false;
        if (msg.hasQuotedMsg) {
            const quotedMsg = await msg.getQuotedMessage();
            isReplyToMe = quotedMsg.fromMe;
        }
        
        if (isMentioned || isReplyToMe) {
             console.log(`🎮 Persona (Gamer) respondendo em ${msg.from}: ${msg.body}`);

            // Recupera histórico
            let history = histories.get(msg.from) || [];
            history.push({ role: "user", content: msg.body });
            
            // Mantém contexto curto para agilidade
            if (history.length > 15) history = history.slice(-15);
            histories.set(msg.from, history);

            await chat.sendStateTyping();
            const customContext = global.customContexts.get(msg.from) || '';
            
            // Força a persona gamer mesmo que customContext exista
            const response = await generateResponse(history, 'persona_chat', customContext);

            history.push({ role: "assistant", content: response });
            histories.set(msg.from, history);

            await client.sendMessage(msg.from, response);
            return;
        }
    }
    */

    // COMANDOS DO RPG

    if (command === '!ajuda') {
        const helpMsg = `📜 **Comandos do Mestre das Sombras**\n\n` +
            `⚔️ **AVENTURA**\n` +
            `*!iniciar* - Começa uma nova aventura (História ou Aventura).\n` +
            `*!parar* - Encerra a aventura atual.\n\n` +
            `👤 **PERSONAGEM**\n` +
            `*!registrar* - Cria seu registro de aventureiro.\n` +
            `*!ficha* - Recebe o modelo de ficha para preencher.\n` +
            `*!status* - Vê seu Nível, XP, Dinheiro e Atributos.\n` +
            `*!giro* - Tenta a sorte na Roleta Diária de Habilidades.\n\n` +
            `🧠 **MEMÓRIA & TREINAMENTO**\n` +
            `*!treinamento* - Ensina regras e contexto para o bot.\n` +
            `*!statusbot* - Vê o que o bot "aprendeu" no treinamento.\n` +
            `*!limpar* - Apaga todas as regras ensinadas.\n\n` +
            `⚙️ **OUTROS**\n` +
            `*!id* - Mostra o ID do chat (para configuração).\n\n` +
            `_O Mestre só responderá se a aventura estiver ativa._`;
        await chat.sendMessage(helpMsg);
        return;
    }

    if (command === '!statusbot') {
        const ctx = global.customContexts.get(msg.from);
        if (!ctx) {
            await msg.reply("🤖 **Memória Vazia:** Nenhuma regra de treinamento gravada.");
        } else {
            // Limita o tamanho para não estourar msg do wpp
            const preview = ctx.length > 2000 ? ctx.substring(0, 2000) + "..." : ctx;
            await msg.reply(`🤖 **Regras Gravadas na Memória:**\n${preview}`);
        }
        return;
    }

    if (command === '!ficha') {
        const fichaTemplate = `📜 FICHA DE PERSONAGEM – INFORMAÇÃO COMPLETA

Nome:
Sexo:
Idade:
Raça / Espécie:
Origem (Deus, Religião, Entidade):

---

🏅 PROGRESSÃO

Rank: E / D / C / B / A / S / SS
Nível:
XP Atual: /
XP para Próximo Nível:

---

📊 ATRIBUTOS

💪 Força (FOR):
🎯 Destreza (DES):
🧠 Inteligência (INT):
⚡ Velocidade (VEL):

PONTOS DE ATRIBUTO PARA DISTRIBUIR:

---

⚡ ENERGIA (PE)

🔒 PE Base (fixo): 10
➕ PE Livre Atual:
📈 PE para Distribuir:

PE Total:

---

📈 GANHOS POR NÍVEL

+2 Pontos de Atributo (PA)
+2 Pontos de Energia (PE)

Aplicação:
1 vez por semana
ou
Antecipada apenas em templos

---

❤️ VIDA (PV)

PV Máximo: 10 + FOR
PV Atual:

---

💰 RECURSOS

Dinheiro:

---

📖 HISTÓRIA

(Origem, passado, motivações e relação com o mundo)

---

⚔️ HABILIDADES

1️⃣ Habilidade:
Custo (PE):

2️⃣ Habilidade:
Custo (PE):

3️⃣ Habilidade:
Custo (PE):

4️⃣ Habilidade:
Custo (PE):

5️⃣ Habilidade:
Custo (PE):

6️⃣ Habilidade:
Custo (PE):

---

📝 OBSERVAÇÕES

(Bênçãos, maldições, juramentos, marcas, efeitos narrativos)`;

        await chat.sendMessage(fichaTemplate);
        await chat.sendMessage("⚠️ **Dica:** Copie a mensagem acima, preencha os dados e me envie para registrar seu herói!");
        return;
    }

    // === REGISTRO DE USUÁRIO ===
    if (command === '!registrar') {
        const { registrarUsuario } = require('./src/supabase');
        // Identifica ID e nome (se possível)
        const userId = msg.author || msg.from;

        await msg.reply(`📝 *Registrando aventureiro...*`);

        let nome = "Aventureiro";
        try {
            const contato = await msg.getContact();
            if (contato && contato.pushname) nome = contato.pushname;
        } catch (e) {
            console.error("Erro ao pegar nome:", e);
        }

        const resultado = await registrarUsuario(userId, nome);

        if (resultado.sucesso) {
            await msg.reply(`✅ **Registro Realizado!**\n\nAgora você pode enviar sua ficha de personagem.\nUse **!ficha** para pegar o modelo.`);
        } else {
            await msg.reply(`⚠️ **Atenção:** ${resultado.erro}`);
        }
        return;
    }

    // === REGISTRO DE FICHA (DETECÇÃO AUTOMÁTICA) ===
    if (msg.body.includes("FICHA DE PERSONAGEM") && msg.body.includes("Nome:")) {
        const { salvarFicha } = require('./src/supabase');
        const userId = msg.author || msg.from;

        await chat.sendMessage("📜 *Processando sua ficha...*");

        const resultado = await salvarFicha(userId, msg.body);

        if (resultado.sucesso) {
            await msg.reply(`✅ **Ficha Salva com Sucesso!**\n\nAgora você é um aventureiro oficial.\nUse **!giro** para testar sua sorte na roleta!`);
        } else {
            if (resultado.erro && resultado.erro.includes("Use !registrar")) {
                await msg.reply(`⚠️ **Acesso Restrito:** Você precisa se registrar antes de enviar a ficha.\n\n👉 Digite **!registrar** primeiro.`);
            } else {
                await msg.reply(`⚠️ **Atenção:** ${resultado.erro}`);
            }
        }
        return;
    }

    if (command === '!status') {
        const { getStatus } = require('./src/supabase');
        const userId = msg.author || msg.from;

        const dados = await getStatus(userId);

        if (!dados) {
            await msg.reply(`❓ **Desconhecido**\nVocê não consta nos registros.\n👉 Use **!registrar** para iniciar sua jornada.`);
            return;
        }

        const fichaStatus = dados.temFicha ? "✅ Entregue" : "❌ Pendente";

        const mensagem = `📜 *STATUS DO AVENTUREIRO*\n` +
            `━━━━━━━━━━━━━━━━━━━━━━\n` +
            `👤 *Nome:* ${dados.nome}\n` +
            `🔰 *Rank:* ${dados.rank}   |   🆙 *Nível:* ${dados.nivel}\n` +
            `🧬 *Raça:* ${dados.raca}\n` +
            `✨ *XP:* ${dados.xp}\n` +
            `━━━━━━━━━━━━━━━━━━━━━━\n` +
            `📊 *ATRIBUTOS*\n` +
            `💪 *FOR:* ${dados.forca || '?'}   |   🎯 *DES:* ${dados.destreza || '?'}\n` +
            `🧠 *INT:* ${dados.inteligencia || '?'}   |   ⚡ *VEL:* ${dados.velocidade || '?'}\n` +
            `\n` +
            `❤️ *PV:* ${dados.pvAtual || '?'}/${dados.pvMax || '?'}\n` +
            `⚡ *PE:* ${dados.peAtual || '?'}/${dados.peTotal || '?'}\n` +
            `💰 *Dinheiro:* ${dados.dinheiro || '0'}\n` +
            `\n` +
            `📝 *Ficha:* ${fichaStatus}\n` +
            `━━━━━━━━━━━━━━━━━━━━━━\n` +
            `🎰 *ROLETA DIÁRIA*\n` +
            `🔄 *Giros:* ${dados.girosUsados}/100\n` +
            `🎁 *Último:* ${dados.ultimoPremio || 'Nenhum'}\n` +
            `━━━━━━━━━━━━━━━━━━━━━━`;

        await chat.sendMessage(mensagem);
        return;
    }

    if (command === '!giro') {
        const { registrarGiro, verificarGiro, verificarFicha } = require('./src/supabase');

        const userId = msg.author || msg.from;

        // 1. Verifica se tem ficha
        const ficha = await verificarFicha(userId);
        if (!ficha) {
            await msg.reply(`⛔ **Acesso Negado!**\n\nVocê precisa registrar sua ficha primeiro.\nUse **!ficha**, preencha e me envie.`);
            return;
        }

        // 2. Verifica status do giro
        const status = await verificarGiro(userId); // Agora retorna dados completos

        if (status && status.giros_hoje >= 100) {
            await msg.reply(`⛔ **Limite Atingido!**\n\nVocê já usou seus 100 giros de hoje.\n_Volte amanhã!_`);
            return;
        }

        // Definição das Habilidades por Rank com Pesos
        const dropTable = [
            {
                rank: 'E',
                weight: 80,
                color: '🟢',
                items: ["Bola de fogo 🔥", "Rajada de vento 💨", "Arremesso de pedra 🪨", "Faísca elétrica ⚡", "Endurecer corpo 🛡️"]
            },
            {
                rank: 'D',
                weight: 50,
                color: '🔵',
                items: ["Explosão de fogo 💥", "Lâmina de vento 🌪️", "Impacto sísmico 🌋", "Escudo elemental 🛡️"]
            },
            {
                rank: 'C',
                weight: 20,
                color: '🟣',
                items: ["Coluna de fogo 🔥", "Prisão de vento 🌬️", "Lança rochosa 🪨", "Pulso elétrico ⚡", "Reforço corporal 💪"]
            },
            {
                rank: 'B',
                weight: 0.5,
                color: '🔴',
                items: ["Explosão elemental ☢️", "Campo de energia 🔮"]
            }
        ];

        // Carrega a imagem da roleta
        try {
            const media = MessageMedia.fromFilePath('./roda.png');
            await client.sendMessage(msg.from, media, { caption: "🎰 *Girando a roleta mística...* (Aguarde...)" });
        } catch (e) {
            console.error("Erro ao carregar roda.png:", e);
            await chat.sendMessage("🎰 *Girando a roleta mística...*");
        }

        // Aguarda 3 segundos para suspense
        await new Promise(resolve => setTimeout(resolve, 3000));

        // Lógica de Sorteio Ponderado
        // 1. Calcula peso total
        const totalWeight = dropTable.reduce((sum, tier) => sum + tier.weight, 0);

        // 2. Sorteia um número entre 0 e totalWeight
        let randomNum = Math.random() * totalWeight;

        // 3. Seleciona o tier correspondente
        let selectedTier = dropTable[0];
        for (const tier of dropTable) {
            if (randomNum < tier.weight) {
                selectedTier = tier;
                break;
            }
            randomNum -= tier.weight;
        }

        // 4. Seleciona item aleatório dentro do tier
        const itemNome = selectedTier.items[Math.floor(Math.random() * selectedTier.items.length)];
        const itemCompleto = `${selectedTier.color} [Rank ${selectedTier.rank}] ${itemNome}`;

        // Registra o prêmio
        const sucesso = await registrarGiro(userId, itemCompleto);

        if (sucesso) {
            // Recarrega status para mostrar contagem atualizada
            const novoStatus = await verificarGiro(userId);
            const totalAgora = novoStatus ? novoStatus.giros_hoje : 0;

            await msg.reply(`✨ O destino revelou sua recompensa:\n\n🎉 **${itemCompleto}** 🎉\n\n_(Giro ${totalAgora}/100 realizado)_`);
        } else {
            await msg.reply(`⛔ **Erro!** Não foi possível registrar o giro. Tente novamente.`);
        }
        return;
    }

    if (command === '!reset' || command === '!parar') {
        histories.set(msg.from, []);
        global.activeSessions.set(msg.from, false);
        global.awaitingModeSelection.set(msg.from, false);
        global.awaitingCharacterDescription.set(msg.from, false);
        await chat.sendMessage('🌑 *O destino foi selado... por enquanto.* (Aventura encerrada).\n_Nota: Suas regras de treinamento foram mantidas._');
        return;
    }

    if (command === '!treinamento') {
        const ctxAtual = global.customContexts.get(msg.from);

        if (ctxAtual) {
            // Se já tem contexto, pergunta o que fazer
            global.awaitingTrainingChoice.set(msg.from, true);
            await chat.sendMessage(
                `🧠 **Memória de Treinamento Encontrada**\n\n` +
                `Já existem regras gravadas para este chat. O que deseja fazer?\n\n` +
                `1️⃣ **Novo Treinamento** (Apagar tudo e começar do zero)\n` +
                `2️⃣ **Continuar** (Adicionar novas regras ao que já existe)\n\n` +
                `👉 *Responda com 1 ou 2.*`
            );
        } else {
            // Se não tem, inicia direto
            global.activeSessions.set(msg.from, true);
            global.sessionModes.set(msg.from, 'training');
            histories.set(msg.from, []); // Reinicia histórico

            const welcome = `🧠 **Modo Treinamento Ativado**\n\n` +
                `Tudo o que você disser agora será gravado como **Regra Absoluta** para o Modo História.\n` +
                `\n` +
                `👉 *Exemplo:* "Seu nome é Aragon.", "Só existe dia.", "O mundo é feito de queijo."\n` +
                `\n` +
                `Diga sua primeira regra!`;
            await chat.sendMessage(welcome);
        }
        return;
    }

    // === SELEÇÃO DE OPÇÃO DE TREINAMENTO ===
    if (isAwaitingTrainingChoice) {
        if (command === '1') {
            // Novo Treinamento
            global.customContexts.delete(msg.from);
            saveContexts();
            global.awaitingTrainingChoice.set(msg.from, false);

            global.activeSessions.set(msg.from, true);
            global.sessionModes.set(msg.from, 'training');
            histories.set(msg.from, []); // Reinicia histórico

            await chat.sendMessage(`🧹 **Memória limpa!**\n🧠 **Modo Treinamento Ativado** (Do Zero)\n\nDiga sua primeira regra!`);
            return;
        } else if (command === '2') {
            // Continuar
            global.awaitingTrainingChoice.set(msg.from, false);

            global.activeSessions.set(msg.from, true);
            global.sessionModes.set(msg.from, 'training');
            histories.set(msg.from, []); // Reinicia histórico

            await chat.sendMessage(`🧠 **Modo Treinamento Ativado** (Continuando)\n\nAs regras anteriores foram mantidas. Pode adicionar mais!`);
            return;
        } else {
            await chat.sendMessage('⚠️ Opção inválida. Digite **1** (Novo) ou **2** (Continuar).');
            return;
        }
    }

    if (command === '!limpar') {
        global.customContexts.delete(msg.from); // Usa delete em vez de set "" para limpar de verdade
        saveContexts();
        await chat.sendMessage("🧹 **Memória limpa!** Todas as regras personalizadas foram apagadas.");
        return;
    }

    if (command === '!iniciar') {
        global.activeSessions.set(msg.from, false); // Pausa sessão anterior se houver
        global.awaitingCharacterDescription.set(msg.from, false); // Reseta
        global.awaitingModeSelection.set(msg.from, true); // Reutilizando este estado para aguardar o "sim"

        const path = require('path');
        const mestrePath = path.join(__dirname, 'mestre.png');
        
        const caption = 
            `🏰 *O MESTRE DAS SOMBRAS CONVOCA VOCÊ!* 🏰\n\n` +
            `Saudações, aventureiro. Uma nova saga está prestes a começar.\n\n` +
            `Você está pronto para adentrar as profundezas deste mundo e escrever sua própria lenda?\n\n` +
            `―――⚖️―――\n` +
            `👉 *Digite "sim" para iniciar sua jornada.*`;

        if (fs.existsSync(mestrePath)) {
            const media = MessageMedia.fromFilePath(mestrePath);
            await client.sendMessage(msg.from, media, { caption: caption });
        } else {
            await chat.sendMessage(caption);
        }
        return;
    }

    // === INICIANDO APÓS O "SIM" ===
    if (isAwaitingMode) {
        if (command === 'sim') {
            global.awaitingModeSelection.set(msg.from, false);
            global.activeSessions.set(msg.from, true);
            global.sessionModes.set(msg.from, 'story'); // Vai direto para o story
            histories.set(msg.from, []); // Reinicia histórico

            const customContext = global.customContexts.get(msg.from) || '';
            const introText = "Mestre, inicie uma saga de RPG literário profundo. Descreva o cenário inicial com detalhes sensoriais e PEÇA MINHA FICHA DE ATRIBUTOS antes de prosseguir.";
            const introPrompt = [{ role: "user", content: introText }];

            await chat.sendStateTyping();
            const response = await generateResponse(introPrompt, 'story', customContext);

            let history = [];
            history.push({ role: "assistant", content: response });
            histories.set(msg.from, history);

            await client.sendMessage(msg.from, response);
            return;
        } else {
            // Se digitar qualquer outra coisa enquanto aguarda o sim, apenas ignora ou avisa
            return;
        }
    }

    // === INTERAÇÃO RPG (Mensagens normais) ===

    // SE A SESSÃO NÃO ESTIVER ATIVA, IGNORA TUDO
    if (!isSessionActive) {
        return;
    }

    console.log(`📩 Mensagem RPG de ${msg.from}: ${msg.body}`);

    // Recupera histórico
    let history = histories.get(msg.from) || [];

    // Adiciona mensagem do usuário
    history.push({ role: "user", content: msg.body });

    // Mantém histórico limpo
    const currentMode = global.sessionModes.get(msg.from) || 'adventure';

    // Configura tamanho do histórico baseado no modo
    // Training: 50 mensagens (memória longa)
    // Story: 20 mensagens
    // Adventure: 12 mensagens
    const maxHistory = currentMode === 'training' ? 50 : (currentMode === 'story' ? 20 : 12);

    if (history.length > maxHistory) {
        history = history.slice(-maxHistory);
    }

    // Atualiza mapa
    histories.set(msg.from, history);

    // Se estiver no MODO DE TREINAMENTO, salva a regra
    if (currentMode === 'training') {
        let ctx = global.customContexts.get(msg.from) || "";
        ctx += `\n- ${msg.body}`; // Adiciona nova regra
        global.customContexts.set(msg.from, ctx); // Salva

        // Feedback visual no console
        console.log(`🧠 Regra gravada para ${msg.from}: ${msg.body}`);

        // Responde apenas confirmando, sem gerar história
        await msg.reply(`✅ **Regra Gravada!**\n_Continue enviando instruções ou digite !iniciar para jogar._`);
        saveContexts();
        return;
    }

    // Gera resposta usando o modo salvo E o contexto acumulado
    await chat.sendStateTyping();
    const customContext = global.customContexts.get(msg.from) || '';
    const response = await generateResponse(history, currentMode, customContext);

    // VERIFICA SE A AVENTURA TERMINOU
    let ended = false;
    if (response.includes("Fim da aventura") || response.includes("Fim da aventura.")) {
        global.activeSessions.set(msg.from, false); // DESATIVA A SESSÃO
        console.log(`💀 Aventura encerrada em ${msg.from}`);
        ended = true;
    }

    // Salva e envia
    history.push({ role: "assistant", content: response });
    histories.set(msg.from, history);

    // Envia apenas o texto (sem imagem para economizar tokens)
    await client.sendMessage(msg.from, response);
});

client.initialize();
