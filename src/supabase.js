const { createClient } = require('@supabase/supabase-js')
require('dotenv').config()

const supabaseUrl = process.env.SUPABASE_URL
const supabaseKey = process.env.SUPABASE_KEY

if (!supabaseUrl || !supabaseKey) {
    console.error("⚠️ SUPABASE_URL ou SUPABASE_KEY não configurados no .env")
}

const supabase = createClient(supabaseUrl || 'https://placeholder.supabase.co', supabaseKey || 'placeholder')

async function registrarUsuario(userId, nome) {
    try {
        // Verifica se já existe
        const { data: existente, error: checkError } = await supabase
            .from('players')
            .select('*')
            .eq('user_id', userId)
            .single()

        if (checkError && checkError.code !== 'PGRST116') {
            console.error("Erro ao verificar usuário:", checkError)
            return { sucesso: false, erro: "Erro de conexão." }
        }

        if (existente) {
            return { sucesso: false, erro: "Você já está registrado!" }
        }

        // Insere novo usuário (sem ficha por enquanto)
        const { error: insertError } = await supabase
            .from('players')
            .insert([
                {
                    user_id: userId,
                    ficha: null,
                    nome: nome,
                    giros_hoje: 0,
                    ultimo_giro: new Date().toISOString(),
                    premios: []
                }
            ])

        if (insertError) {
            console.error("Erro ao registrar usuário:", insertError)
            return { sucesso: false, erro: "Erro ao criar registro." }
        }

        return { sucesso: true }
    } catch (e) {
        console.error("Erro registrarUsuario:", e)
        return { sucesso: false, erro: "Erro interno." }
    }
}

async function salvarFicha(userId, fichaTexto) {
    try {
        // Verifica se usuário existe
        const { data: usuario, error: checkError } = await supabase
            .from('players')
            .select('*')
            .eq('user_id', userId)
            .single()

        if (!usuario) {
            return { sucesso: false, erro: "Usuário não encontrado. Use !registrar primeiro." }
        }

        if (usuario.ficha) {
            return { sucesso: false, erro: "Você já possui uma ficha registrada! Contacte um administrador se precisar resetar." }
        }

        // Tenta extrair o nome da ficha para atualizar o cadastro
        const matchNome = fichaTexto.match(/(?:Nome:|\*Nome:\*)\s*(.*)/i);
        const nomeExtraido = matchNome ? matchNome[1].trim() : usuario.nome;

        // Atualiza a ficha (salvando como objeto JSON) e o nome
        const { error: updateError } = await supabase
            .from('players')
            .update({
                ficha: { texto: fichaTexto, data_cadastro: new Date().toISOString() },
                nome: nomeExtraido
            })
            .eq('user_id', userId)

        if (updateError) {
            console.error("Erro ao salvar ficha:", updateError)
            return { sucesso: false, erro: "Erro ao atualizar ficha no banco." }
        }

        return { sucesso: true }
    } catch (e) {
        console.error("Erro salvarFicha:", e)
        return { sucesso: false, erro: "Erro interno." }
    }
}

async function verificarFicha(userId) {
    try {
        const { data, error } = await supabase
            .from('players')
            .select('*')
            .eq('user_id', userId)
            .single()

        if (error || !data) return null;
        return data.ficha; // Retorna o campo ficha se existir
    } catch (e) {
        return null;
    }
}

async function verificarGiro(userId) {
    try {
        const { data, error } = await supabase
            .from('players')
            .select('*')
            .eq('user_id', userId)
            .single()

        if (error || !data) return null;

        // Reset Diário
        const hoje = new Date().toISOString().split('T')[0];
        const ultimaData = data.ultimo_giro ? data.ultimo_giro.split('T')[0] : '';

        if (hoje !== ultimaData) {
            // Se for outro dia, reseta
            await supabase
                .from('players')
                .update({ giros_hoje: 0, ultimo_giro: new Date().toISOString() })
                .eq('user_id', userId);

            return { ...data, giros_hoje: 0 };
        }

        return data;
    } catch (e) {
        console.error("Erro verificarGiro:", e)
        return null;
    }
}

async function registrarGiro(userId, premio) {
    try {
        const dados = await verificarGiro(userId);
        if (!dados) return false;

        // Limite de 100 giros
        if (dados.giros_hoje >= 100) return false;

        // Atualiza
        const novoTotal = dados.giros_hoje + 1;
        const novosPremios = dados.premios || [];
        novosPremios.push({ item: premio, data: new Date().toISOString() });

        const { error } = await supabase
            .from('players')
            .update({
                giros_hoje: novoTotal,
                premios: novosPremios,
                ultimo_giro: new Date().toISOString()
            })
            .eq('user_id', userId);

        if (error) {
            console.error("Erro ao registrar giro:", error);
            return false;
        }

        return true;
    } catch (e) {
        console.error("Erro registrarGiro:", e);
        return false;
    }
}

async function getStatus(userId) {
    try {
        const { data: usuario, error } = await supabase
            .from('players')
            .select('*')
            .eq('user_id', userId)
            .single()

        if (error || !usuario) return null;

        const texto = (usuario.ficha && usuario.ficha.texto) ? usuario.ficha.texto : "";

        const extrair = (regex, padrao = "?") => {
            const match = texto.match(regex);
            return (match && match[1] && match[1].trim()) ? match[1].trim() : padrao;
        };

        const dadosFicha = {
            nivel: extrair(/(?:Nível|Nivel):\s*(\d+)/i, "1"),
            rank: extrair(/Rank:\s*([^\n\/]+)/i, "E"),
            xp: extrair(/XP Atual:\s*([^\n\/]*)/i, "0"),
            forca: extrair(/(?:Força|FOR)[^:]*:\s*([^\n]*)/i),
            destreza: extrair(/(?:Destreza|DES)[^:]*:\s*([^\n]*)/i),
            inteligencia: extrair(/(?:Inteligência|INT)[^:]*:\s*([^\n]*)/i),
            velocidade: extrair(/(?:Velocidade|VEL)[^:]*:\s*([^\n]*)/i),
            peAtual: extrair(/PE Livre Atual:\s*([^\n]*)/i),
            peTotal: extrair(/PE Total:\s*([^\n]*)/i),
            pvMax: extrair(/PV Máximo:\s*([^\n]*)/i),
            pvAtual: extrair(/PV Atual:\s*([^\n]*)/i),
            dinheiro: extrair(/Dinheiro:\s*([^\n]*)/i),
            raca: extrair(/(?:Raça|Espécie)[^:]*:\s*([^\n]*)/i, "Desconhecido")
        };

        const girosRestantes = 100 - (usuario.giros_hoje || 0);
        const ultimoPremio = usuario.premios && usuario.premios.length > 0
            ? usuario.premios[usuario.premios.length - 1].item
            : "Nenhum";

        return {
            nome: usuario.nome || "Aventureiro",
            ...dadosFicha,
            girosUsados: usuario.giros_hoje || 0,
            girosRestantes: girosRestantes,
            ultimoPremio: ultimoPremio,
            temFicha: !!usuario.ficha
        };
    } catch (e) {
        console.error("Erro getStatus:", e);
        return null;
    }
}

module.exports = { registrarUsuario, salvarFicha, verificarFicha, verificarGiro, registrarGiro, getStatus };
