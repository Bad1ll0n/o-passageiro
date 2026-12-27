# O Passageiro

Minijogos entre paragens, contra quem vai no mesmo comboio.

## Abrir

1. Faz duplo clique em `Abrir o jogo.cmd` (precisa do Node.js 20 ou mais recente).
2. No telemóvel, Android ou iPhone, liga-te à mesma rede Wi-Fi e abre o endereço que aparece na janela, por exemplo `http://192.168.1.50:4173`.
3. Se o Windows perguntar, permite o acesso na rede de casa que estás a usar. Sem isso o telemóvel não chega ao jogo.

No telemóvel podes usar "Adicionar ao ecrã principal" para o abrir com ícone.

## Modos

- **Apanhar o comboio:** escolhes linha, estação e hora. Quem escolher o mesmo comboio joga os mesmos jogos ao mesmo tempo, mesmo entrando noutra estação. Começa sozinho à hora de partida.
- **Jogar com amigos:** crias uma sala com um código de 5 letras e mandas o convite. Quem tocar em Partir começa para todos.
- **Viajar sozinho:** contra três adversários simulados.
- **Treinar:** qualquer um dos 18 jogos, em dois níveis.

## Pôr na internet (Render)

O jogo está em https://o-passageiro.onrender.com, no plano grátis. Cada envio para o ramo `main` do repositório privado `o-passageiro` no GitHub atualiza o site sozinho, segundo o `render.yaml`.

O plano grátis adormece após 15 minutos sem pedidos e demora cerca de 1 minuto a acordar. Para não adormecer, muda-se o plano no Render. Tem de haver só uma instância: quem vai no mesmo comboio tem de estar no mesmo servidor.

Noutro alojamento com Node.js: `node servidor.js` com `ONLINE=1` e `PORT` definidos, atrás de HTTPS.

## Pontos, passe e classificações

- **Anti-batota:** o telemóvel envia só os toques. O servidor refaz a partida e calcula os pontos. A semente de cada jogo só é revelada quando ele começa. Um programa que jogue sozinho, toque a toque, ainda pode passar.
- **Passe:** cada jogador tem um código de 16 letras e números, sem email nem palavra-passe. A base de dados guarda só a impressão digital do código, a alcunha, os pontos e as medalhas. Um passe parado há um ano é apagado, e o jogador pode apagá-lo em «Mudar de telemóvel».
- **Classificações:** uma por linha, de segunda a domingo. Contam os comboios do horário. As salas de amigos contam para o passe, mas não para a linha. Viajar sozinho e treinar não contam.

### Guardar o progresso na internet (Neon)

O Render grátis apaga os ficheiros quando reinicia, por isso o progresso vai para uma base de dados Postgres. Neste computador fica em `dados/progresso.json`.

1. Criar uma conta em https://neon.com (plano grátis, sem cartão) e um projeto na região AWS Europe (Frankfurt). A região não se pode mudar depois.
2. Em Connect, copiar a ligação que começa por `postgresql://`. Tem a palavra-passe lá dentro: é secreta e não vai para o código.
3. No Render, em o-passageiro > Environment, criar a variável `DATABASE_URL` com essa ligação.

As tabelas criam-se sozinhas. O plano grátis dá 100 horas de computação por mês (400 horas acordada, no tamanho mais pequeno) e adormece após 5 minutos parada. Por isso o servidor grava em grupos: se falhar de repente, podem perder-se até 10 minutos de progresso. Num reinício normal grava antes de fechar. Se as horas acabarem, joga-se na mesma e o progresso espera na memória do servidor.

Serve qualquer Postgres com certificado válido. Sem `DATABASE_URL` o jogo funciona, mas avisa que o progresso se perde quando o servidor reinicia.

## Ficheiros

- `servidor.js`: serve o jogo e mantém os jogadores em sincronia.
- `publico/viagem.js`: estações, tempos, sorteio dos jogos e fases da viagem.
- `publico/horario.js`: escolha do comboio, dias úteis e feriados nacionais, e divisão da viagem em jogos.
- `publico/horarios-cp.js`: 902 comboios tirados dos PDF da CP (Cascais desde 8/11/2026, Sintra e Azambuja desde 13/12/2026).
- `publico/jogos.js`: os 18 minijogos.
- `publico/app.js`, `motor.js`, `index.html`, `estilo.css`, `cena.js`, `som.js`: ecrãs, visual e som.
- `testes/`: confere o horário e joga todos os jogos automaticamente (`npm test`). `node testes/carga.js 600 20` simula 600 jogadores. `TESTE_PG=postgres://…` corre os testes do progresso num Postgres deste computador (apaga as tabelas).
- `progresso.js`, `dados.js`: passe, classificações e onde ficam guardados. `publico/premios.js`: níveis e medalhas.
- `render.yaml`: instalação no Render.

## Limites desta versão

- Os tempos são os do horário, não a posição real do comboio. Atrasos, greves, supressões e comboios especiais não aparecem.
- Quando a CP mudar os horários, é preciso atualizar `horarios-cp.js`.
- Aberto neste computador, só joga junto quem estiver na mesma rede. Na internet, joga toda a gente.
- Se o servidor reiniciar a meio, os telemóveis voltam a ligar, e o jogo em curso continua. Perdem-se os totais dos troços anteriores dessa viagem (o passe mantém-se) e as salas de amigos.
- As alcunhas só têm um filtro simples de insultos.
- No PDF de Sintra corrigi uma gralha: Queluz-Belas às 19:33, entre 19:10 e 19:15, passou a 19:13.
- Ninguém confirma se o jogador vai mesmo no comboio: também dá para jogar em casa.
- As letras vêm do Google Fonts. Sem internet, o jogo usa letras do sistema.
