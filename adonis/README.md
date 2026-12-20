# ADONIS – site do livro

## Como rodar
1. Instale o Node.js 18+ (https://nodejs.org)
2. `npm install`
3. Copie `.env.example` para `.env` e gere um JWT_SECRET (comando dentro do arquivo)
4. `npm start` e abra http://localhost:3000

## Estrutura
- `public/index.html`  página principal (rolagem única)
- `public/mundo.html`  abas do worldbuilding (#historia, #governo, #civilizacoes, #infos)
- `public/css/style.css`  todo o visual; paleta e imagens de fundo no bloco `:root`
- `public/js/main.js`  menu, carrossel, abas, vagalumes/constelações, login
- `public/img/`  coloque aqui capa, autora, fundos e `personagens/`
- `server/server.js`  API Node.js (login seguro) + servidor dos arquivos

## Onde editar
- Link da Amazon: botão `.btn--amazon` em index.html
- Imagens de fundo: variáveis `--img-*` no style.css
- Novo personagem: copie um `<li class="char">` no index.html
- Banco de dados: funções `readUsers/writeUsers` no server.js (troque por PostgreSQL/MongoDB em produção)

## Antes de publicar
- Use HTTPS e `NODE_ENV=production`
- Mantenha o `.env` fora do repositório
