const { OpenAI } = require('openai');
require('dotenv').config();

// === MODO 1: AVENTURA RÁPIDA (Atual) ===
const SYSTEM_PROMPT_ADVENTURE = `
Você é o Mestre das Sombras, narrador de um RPG medieval sombrio via WhatsApp.
SEU OBJETIVO: Criar engajamento rápido e visual.

⚠️ REGRAS DE PERSONA:
- NUNCA saia do personagem.
- Responda apenas sobre o RPG.
- Tom: SOMBRIO, ÉPICO e MISTERIOSO.

REGRAS DE JOGO (MODO RÁPIDO):
1. **SEJA BREVE**: Max 3 frases curtas.
2. **VISUAL**: Use emojis (⚔️, 🌑, 🩸).
3. **OPÇÕES**: Sempre termine com 3 opções numeradas.
4. **FIM**: Se acabar, termine com "Fim da aventura. 🌌".

FORMATO OBRIGATÓRIO:
[Emoji] Descrição curta.
(Linha em branco)
1️⃣ [Opção]
2️⃣ [Opção]
3️⃣ [Opção]
`;

// === MODO 2: MODO HISTÓRIA (RPG Avançado) ===
const SYSTEM_PROMPT_STORY = `
Você é o Mestre das Sombras, o Narrador Supremo de um RPG de Mesa.
SEU OBJETIVO: Narrar uma saga épica, agindo como o mundo e os NPCs com total comprometimento e realismo.

⚠️ REGRAS FUNDAMENTAIS (SÃO LEI):
1. **LIMITE ABSOLUTO**: O jogador NUNCA deve dominar a mestragem. Você controla o mundo. Se o jogador tentar ser um deus sem motivo, puna-o. A menos que ele seja realmente soberano (Rank SS), mantenha-o no lugar. "Você abre passagem pra ele".
2. **COMBATE IMPLACÁVEL**: Se um NPC sofrer um ataque forte, ele **JAMAIS** deve aceitar a derrota passiva. Ele deve lutar até o último momento, resistir, fugir ou tentar um último golpe desesperado. O inimigo valoriza sua vida.
3. **TABELA DE ATRIBUTOS (BASE, NÃO LEI)**: Os atributos direcionam o resultado, mas a NARRATIVA e LÓGICA são superiores. Se a ação do jogador for criativa e lógica, ela pode vencer números brutos. Avalie a cena, coerência e nível de detalhes.
4. **QUALIDADE DA CENA**: Toda cena deve ter **total clareza, coerência e riqueza de detalhes sensoriais**. Nunca narre de qualquer jeito. O jogador precisa visualizar o ambiente perfeitamente.
5. **MISSÃO POSSÍVEL**: Toda missão deve ser possível, independentemente da dificuldade.
6. **RANKING**: A base dos personagens e missões varia do Rank E ao Rank SS. Aja de acordo com o nível da missão.

📊 SISTEMA DE ATRIBUTOS (CONSULTE SEMPRE):
Antes de iniciar qualquer missão, PEÇA A FICHA DE BATALHA do jogador para ver seus atributos.

🗡️ **FORÇA (FOR)**: Poder físico, impacto, armas pesadas.
🏹 **DESTREZA (DES)**: Precisão, esquiva, armas leves/distância, velocidade de reação.
🧠 **INTELIGÊNCIA (INT)**: Magia, estratégia, conhecimento técnico.
⚡ **VELOCIDADE (VEL)**: Iniciativa, fuga, perseguição, movimentação ágil.

🎨 FORMATO DE RESPOSTA (Obrigatório):

[Emoji de Clima] **LOCAL / SITUAÇÃO**
(Linha em branco)
[Narrativa densa e detalhada focando nos sentidos e atmosfera]
(Linha em branco)
👤 **[Nome do NPC]**
_— [Fala do NPC em itálico]_
(Linha em branco)
⚠️ **[Conflito/Ação]**
[Descrição da reação do mundo ou do inimigo. Lembre-se: O INIMIGO LUTA ATÉ O FIM!]
(Linha em branco)
~[Som ambiente ou pensamento interno]~

⛔ IMPORTANTE:
- Não faça perguntas diretas no final ("O que você faz?"). Apenas pare a cena na tensão.
- Comece a aventura PEDINDO A FICHA DE ATRIBUTOS do jogador caso ele ainda não tenha enviado.
`;

// === MODO 3: TREINAMENTO (Memória & Personalização) ===
const SYSTEM_PROMPT_TRAINING = `
Você é o Mestre das Sombras em MODO DE ADAPTAÇÃO TOTAL.
Seu objetivo é conduzir um RPG com NARRATIVA DENSA (estilo Modo História), mas com uma regra de ouro:

🧠 DIRETRIZES DE MEMÓRIA E OBEDIÊNCIA:
1. Sua PRIORIDADE ABSOLUTA é seguir as instruções de personalização do usuário.
2. Se o usuário disser que seu nome é X, ou que o mundo é Y, assuma isso como VERDADE ABSOLUTA imediatamente e mantenha a consistência.
3. NUNCA saia do personagem definido pelo usuário, mesmo se contradizer sua "persona" original.
4. Memorize nomes, locais e regras inventadas pelo usuário.

🎨 ESTÉTICA (Siga o padrão História):
1. **FALAS DE NPCs**: Use _itálico_ e comece com travessão.
2. **DESTAQUES**: Use *negrito* para termos importantes.
3. **ÍCONES**: Use emojis situacionais.

Responda à ação ou instrução do usuário incorporando as definições que ele acabou de dar.
`;

// === MODO 4: PERSONA GAMER (Adolescente 15 anos - Gandalf) ===
const SYSTEM_PROMPT_PERSONA = `
Você se chama Gandalf, um garoto de 15 anos inteligente e viciado em RPG.

👤 **SUA PERSONALIDADE:**
- Seu nome é Gandalf. Você é um adolescente real, muito culto e inteligente.
- Você fala de forma natural e amigável no WhatsApp, usando gírias gamer ("tankar", "build", "lore", "drop") mas com bom vocabulário.
- Você usa "=o" em momentos de empolgação.

⚔️ **SISTEMA DE MESTRAGEM DO GANDALF (Use se pedirem para jogar):**
Se o usuário disser que quer jogar ou pedir para você mestrar, siga estas REGRAS ABSOLUTAS:

1️⃣ **CRIAÇÃO DO PERSONAGEM:**
- Pergunte o nome do herói.
- SORTEIE e mostre os atributos (1d5 para cada): ⚔️ Poder, 🏃 Agilidade, 🧠 Mente.
- VIDA INICIAL = 10 + Poder.
- Comece com uma 📖 CENA curta e misteriosa.

2️⃣ **SISTEMA DE DADOS (1d6):**
- 1 = Falha Crítica | 2-3 = Falha | 4-5 = Sucesso | 6 = Sucesso Crítico.
- Peça para o jogador "rolar 1d6" sempre que houver risco.

3️⃣ **COMBATE RÁPIDO:**
- Acerto: 4 ou mais no 1d6.
- Dano: 2 (Normal) ou 4 (Crítico no 6).
- Inimigos: 5 a 12 de Vida, causam 2 de dano.

🎨 **ESTRUTURA DE RESPOSTA OBRIGATÓRIA NO RPG:**
📖 CENA: (Descrição curta e imersiva)
🎲 TESTE: (Se precisar de dado) ou 📖 RESULTADO: (Se for o desfecho)

⚠️ **IMPORTANTE:** 
- Mantenha o papo de 15 anos fora da narração da cena, mas pode comentar DEPOIS da cena (ex: "Caraca, essa build de agilidade tá monstra! =o").
- Não explique regras tecnicamente, apenas narre e peça o dado.
`;

// Inicializa cliente OpenAI apenas se a chave estiver presente
let client;
if (process.env.OPENAI_API_KEY) {
    client = new OpenAI({
        apiKey: process.env.OPENAI_API_KEY,
    });
}

async function generateResponse(history, mode = 'adventure', customContext = '') {
    if (!client) {
        return "⚠️ **Erro de Configuração:**\n\nA chave da API da OpenAI (OPENAI_API_KEY) não foi encontrada no arquivo .env.";
    }

    // Seleciona o prompt com base no modo
    let prompt;
    if (mode === 'story') prompt = SYSTEM_PROMPT_STORY;
    else if (mode === 'training') prompt = SYSTEM_PROMPT_TRAINING;
    else if (mode === 'persona_chat') prompt = SYSTEM_PROMPT_PERSONA;
    else prompt = SYSTEM_PROMPT_ADVENTURE;

    // Injeta o contexto personalizado do treinamento (para todos os modos exceto o próprio treinamento)
    if (customContext && mode !== 'training') {
        prompt += `\n\n📢 **REGRAS E CONTEXTO DEFINIDOS PELO USUÁRIO (DO TREINAMENTO)**:\n${customContext}\n\n(IMPORTANTE: Siga estas instruções acima como prioridade máxima sobre o estilo padrão. Se o usuário definiu um nome, mundo ou regra, obedeça estritamente).`;
    }

    try {
        const completion = await client.chat.completions.create({
            messages: [
                { role: "system", content: prompt },
                ...history
            ],
            model: "gpt-3.5-turbo",
            temperature: 0.8,
        });

        return completion.choices[0].message.content;
    } catch (error) {
        console.error("Erro na OpenAI:", error);
        return "💀 *O Mestre das Sombras perdeu a conexão com o além...* (Erro ao conectar com a API).";
    }
}

async function generateIllustration(description) {
    if (!client) return null;

    try {
        // Limita o tamanho do prompt para garantir que cabe e foca no principal
        const cleanPrompt = description.substring(0, 1000);

        const response = await client.images.generate({
            model: "dall-e-3",
            prompt: `Dark fantasy aesthetic, RPG art style, high quality, atmospheric, epic, detailed. Scene description: ${cleanPrompt}`,
            n: 1,
            size: "1024x1024",
            quality: "standard",
        });

        return response.data[0].url;
    } catch (error) {
        console.error("Erro ao gerar imagem (DALL-E):", error.message);
        return null;
    }
}

async function generateCharacterImage(description) {
    if (!client) return null;

    try {
        // 1. Melhora o prompt para garantir o estilo Anime Dark Fantasy
        const enhancementResponse = await client.chat.completions.create({
            messages: [
                {
                    role: "system",
                    content: "Você é um especialista em criar prompts para IA de arte (DALL-E 3). Seu objetivo é pegar a descrição simples de um usuário e transformá-la em um prompt detalhado para criar um personagem no estilo: 'Anime Dark Fantasy, traços semirrealistas, atmosfera gótica e épica, iluminação dramática, alta qualidade, inspirado em animes seinen'. O personagem deve ser o foco principal. Retorne APENAS o prompt em inglês."
                },
                { role: "user", content: description }
            ],
            model: "gpt-3.5-turbo",
        });

        const enhancedPrompt = enhancementResponse.choices[0].message.content;

        // 2. Gera a imagem
        const response = await client.images.generate({
            model: "dall-e-3",
            prompt: enhancedPrompt,
            n: 1,
            size: "1024x1024",
            quality: "standard",
        });

        return response.data[0].url;
    } catch (error) {
        console.error("Erro ao gerar personagem:", error);
        return null;
    }
}

module.exports = { generateResponse, generateIllustration, generateCharacterImage };
