# FabriBloco MZ — Gestão da fábrica de blocos e pavê

Sistema de gestão para fábricas de blocos e pavê. Funciona no computador, Android e iPhone (instala-se como app a partir do browser) e **funciona sem internet** — os dados ficam no aparelho.

## Módulos
- **Painel** — vendas, despesas, lucro, a receber, produção do dia, perdas, máquinas e alertas
- **Produção diária** — por turno, máquina, produto e operador; partidas/perdas; un/hora
- **Máquinas** — paragens (motivo e tempo), disponibilidade, manutenções preventivas/correctivas
- **Matéria-prima** — cimento, areia, pó de pedra, brita, corante: entradas, consumo automático pela receita, dias de stock, alertas
- **Produtos e stock** — stock no estaleiro, reservado, disponível, custo por unidade (matérias + indirectos), margem, acerto de stock
- **Encomendas** — com adiantamento, estado de entrega e pagamento, ficha da encomenda
- **Entregas** — guias de entrega (imprimíveis); o stock sai quando a entrega é registada
- **Clientes**, **Despesas**, **Recebimentos** (M-Pesa, e-Mola, transferência, numerário, cheque)
- **Resumo financeiro** — vendas × despesas × lucro, despesas por categoria, lucro por produto
- **Relatórios** — produção, vendas, financeiro e stock; diário/semanal/mensal; imprimir/PDF/CSV (Excel)
- **Utilizadores** — Administrador, Gestor, Operador (o operador não vê preços, custos nem lucros)
- **Definições e backup** — dados da empresa, backup/restauro em ficheiro, registo de actividade

## Como abrir
Servir a pasta com qualquer servidor estático (ex.: `python3 -m http.server`) e abrir `index.html`.
- `index.html?demo` abre com 4 meses de dados de demonstração (admin / admin123 · operador / 1234).
- Sem `?demo`, aparece o assistente de configuração da empresa.

Ficheiros: `index.html`, `styles.css`, `data.js` (dados, cálculos, demo), `app.js` (interface), `sw.js` (offline), `manifest.json`.

Para personalizar para um cliente: nome da empresa nas Definições; cores em `styles.css` (`--pri-*`, `--lateral`); nome do produto em `app.js` ("FabriBloco MZ").

Vídeo de demonstração: `../demo/FabriBloco-MZ-demo.mp4`.
