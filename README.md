# Bot Mestre das Sombras - WhatsApp RPG

Este é um bot narrador de RPG para WhatsApp, desenvolvido em Node.js usando `whatsapp-web.js` e `OpenAI`.

## Configuração

1.  **Instale as dependências:**
    ```bash
    npm install
    ```

2.  **Configure o ambiente:**
    - Cople o arquivo `.env.example` para `.env`:
    ```bash
    cp .env.example .env
    ```
    - Adicione sua **Chave de API da OpenAI** (necessária para gerar as histórias). Se não tiver, o bot retornará um erro.
    - Deixe o `WHATSAPP_GROUP_ID` vazio inicialmente.

3.  **Execute o bot:**
    ```bash
    node index.js
    ```

4.  **Conecte o WhatsApp:**
    - Escaneie o QR Code que aparecerá no terminal com seu celular (WhatsApp > Aparelhos conectados > Conectar aparelho).

5.  **Pegue o ID do Grupo:**
    - Envie qualquer mensagem no grupo onde o bot deve funcionar.
    - O console mostrará o ID do grupo (algo como `120363023456789@g.us`).
    - Pare o bot (`Ctrl+C`), coloque esse ID no arquivo `.env` na variável `WHATSAPP_GROUP_ID`.

6.  **Reinicie o bot:**
    ```bash
    node index.js
    ```
    - Agora o bot responderá apenas nesse grupo!

## Comandos

- `!reset`: Reinicia a história e o contexto.

## Funcionalidades

- Narra histórias curtas e imersivas.
- Oferece escolhas interativas.
- Gerencia batalhas ("Lutar").
- Mantém o foco no RPG.

## Observações

- O bot mantém o histórico da conversa em memória enquanto está rodando. Se reiniciar, o contexto é perdido.
