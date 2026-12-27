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

O jogo está preparado, mas ainda não está online. São precisas uma conta no GitHub e outra no Render.

1. Pôr esta pasta num repositório privado do GitHub.
2. No Render, escolher New > Blueprint e apontar para esse repositório. O ficheiro `render.yaml` trata do resto.
3. O Render dá um endereço `https://….onrender.com`. É esse que se abre no telemóvel.

O plano grátis adormece após 15 minutos sem pedidos e demora cerca de 1 minuto a acordar. Para não adormecer, muda-se o plano no Render. Tem de haver só uma instância: quem vai no mesmo comboio tem de estar no mesmo servidor.

Noutro alojamento com Node.js: `node servidor.js` com `ONLINE=1` e `PORT` definidos, atrás de HTTPS.

## Ficheiros

- `servidor.js`: serve o jogo e mantém os jogadores em sincronia.
- `publico/viagem.js`: estações, tempos, sorteio dos jogos e fases da viagem.
- `publico/horario.js`: escolha do comboio, dias úteis e feriados nacionais, e divisão da viagem em jogos.
- `publico/horarios-cp.js`: 902 comboios tirados dos PDF da CP (Cascais desde 8/11/2026, Sintra e Azambuja desde 13/12/2026).
- `publico/jogos.js`: os 18 minijogos.
- `publico/app.js`, `motor.js`, `index.html`, `estilo.css`, `cena.js`, `som.js`: ecrãs, visual e som.
- `testes/`: confere o horário e joga todos os jogos automaticamente (`npm test`). `node testes/carga.js 600 20` simula 600 jogadores.
- `render.yaml`: instalação no Render.

## Limites desta versão

- Os tempos são os do horário, não a posição real do comboio. Atrasos, greves, supressões e comboios especiais não aparecem.
- Quando a CP mudar os horários, é preciso atualizar `horarios-cp.js`.
- Enquanto não estiver na internet, só joga junto quem estiver na rede deste computador.
- Se o servidor reiniciar a meio, os telemóveis voltam a ligar, mas perdem-se os pontos dessa viagem e as salas de amigos.
- As alcunhas só têm um filtro simples de insultos.
- No PDF de Sintra corrigi uma gralha: Queluz-Belas às 19:33, entre 19:10 e 19:15, passou a 19:13.
- O servidor confia nos pontos que cada telemóvel envia. Serve para testar entre amigos, não para prémios.
- As letras vêm do Google Fonts. Sem internet, o jogo usa letras do sistema.
