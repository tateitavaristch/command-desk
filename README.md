# Command Desk — painel pessoal editável e persistente

Um painel pessoal de página inicial que junta, numa tela só, o dia de hoje, as ações que não podem se perder, decisões, registro diário, grade semanal, links por assunto, um laboratório de ideias e os dias de pregão — tudo editável na própria página e persistente entre visitas.

## Síntese

A maioria dos painéis pessoais nasce como uma lista estática de links e morre assim: o conteúdo envelhece, as tarefas do dia somem quando o dia vira e qualquer ajuste exige editar código. O Command Desk inverte isso com três decisões simples:

1. **Tudo é editável na tela.** Links, tarefas, decisões, grade semanal e tabela de laboratório podem ser incluídos, excluídos e reordenados arrastando — sem tocar em código.
2. **Nada se perde na virada do dia.** Ação não cumprida continua aberta no dia seguinte, marcada como atrasada, até ser concluída ou excluída pela pessoa. Uma rotina diária pode alimentar as ações do dia sem duplicar nem apagar o que já existe.
3. **Uma fonte por informação.** Seções recolhíveis com cor própria (Hoje, Ações, Respostas & Decisões, Diário de Bordo, Grade Semanal, Divergências), menu suspenso discreto e cada aba podendo abrir em janela solta para uso lado a lado.

## Contexto

O projeto nasceu do uso diário real de um painel pessoal como página inicial e agenda eletrônica, iterado a partir de atritos concretos: campos duplicados para a mesma informação, botões desproporcionais, seções sem cor, links impossíveis de reordenar, tarefas que desapareciam. Cada funcionalidade aqui responde a um desses atritos. Esta é a versão pública e genérica desse desenho: código e estrutura reutilizáveis, apenas dados de exemplo sintéticos — nenhum dado de quem usa a versão pessoal.

## O que tem

- **Diário** — Hoje (agenda, prioridades, pendências e observações editáveis), Ações do Dia com rolagem automática de atrasadas, Respostas & Decisões editáveis, Diário de Bordo reflexivo com cópia em Markdown, Grade Semanal editável e Divergências para decidir. Seções recolhíveis, altura uniforme, cor de destaque por seção.
- **Hub** — links separados por assunto em seções coloridas; arrastar para reordenar dentro da seção, excluir e incluir mantendo o padrão visual.
- **LAB** — tabela de ativos/ideias congelados, arquivados e backlog estratégico, editável por inteiro (incluir, excluir, reordenar).
- **Assistente** — caixa de mensagens e anotações com ponto de integração para um assistente externo ler e responder (rotina agendada, por exemplo).
- **Polites** — aberturas e fechamentos da última semana de pregão, um bloco retrátil por dia, só resumo e números-chave; alimentado pela rotina (`POST /api/polites/alimentar`), mantendo os últimos 7 dias de pregão.
- **Code** — estado, sincronização e exportação/importação do painel em JSON.
- **Acesso Rápido** no cabeçalho, arrastável, com inclusão e exclusão de botões.
- Menu ☰ sem rótulo, **reordenável arrastando pela alça** (mouse e toque, ordem persistente); cada aba abre em janela solta (`?aba=hub`, `?aba=polites` etc.).

## Como rodar

Sem servidor, só abrir `public/index.html` no navegador: o estado fica no `localStorage`.

Com sincronização entre dispositivos, publique o Worker (Cloudflare) com um KV:

```sh
npx wrangler kv namespace create ESTADO   # cole o id em wrangler.toml
npx wrangler deploy
```

O Worker serve os arquivos de `public/`, expõe `GET/PUT /api/estado` (com controle de revisão, para uma janela velha não apagar edição de outra), `POST /api/acoes/alimentar` e `POST /api/polites/alimentar` para a rotina diária e `GET /health`.

> **Autenticação:** o painel guarda dados pessoais. Antes de expor a URL, coloque-o atrás de um controle de acesso (por exemplo, Cloudflare Access restrito ao seu e-mail) e, se quiser, defina o segredo `WRITE_TOKEN` para exigir `Authorization: Bearer <token>` nas escritas da API.

## Alimentação diária automática

Uma rotina agendada (cron, GitHub Actions, agendador do sistema) pode, toda manhã:

1. `PUT /api/estado` com o bloco `hoje` do dia (agenda, prioridades, pendências);
2. `POST /api/acoes/alimentar` com as ações do dia — a mescla não duplica (por chave ou título) e nunca apaga tarefa aberta de dias anteriores.

Exemplos de carga em `examples/alimentacao-diaria.json` e `examples/polites.json`. A abertura e o fechamento do mesmo dia se completam sem apagar o bloco já registrado.

## Estrutura

```
public/          interface (HTML, CSS e JS sem dependências)
src/worker.js    Worker: arquivos estáticos + API de estado no KV
src/core.js      regras puras (rolagem de ações, mescla diária, validação)
test/            testes das regras e da API
examples/        dados sintéticos de exemplo
```

## Testes

```sh
npm test
```

## Licença

MIT.
