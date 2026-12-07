# ObraPro MZ — plano (sistema de gestão de obras para empreiteiros)

Produto para vender a várias construtoras (rebrand por cliente). Online com sincronização; funciona sem rede no estaleiro.
Preço proposto: 45.000 MT pagamento único (inclui 12 meses de alojamento); renovação opcional 6.000 MT/ano.

## Tipos de obra (fases pré-definidas, editáveis)
- Edifício: estaleiro, fundações, estrutura, alvenaria, cobertura, instalações, acabamentos
- Estrada: estaleiro, desmatação, terraplenagem (escavação/aterro), sub-base e base, drenagem, pavimentação, sinalização
- Ponte: estaleiro, fundações/estacas, pilares e encontros, tabuleiro, lajes de transição, acabamentos e guardas
- Drenagem / água e saneamento / outra: fases livres
Progresso com unidade própria (m², m³, ton, km), por troço nas estradas (PK), % geral ponderada pelo valor orçamentado.

## Módulos
1. Obras — cliente, local, tipo, valor do contrato, datas, estado; várias em simultâneo
2. Trabalhadores — equipas por obra, presença diária, diária ou salário mensal, horas extra
3. Salários — calculados pelas presenças; vales/adiantamentos; pago e em dívida
4. Stock e materiais — cimento, ferro, blocos, brita, areia, betume, manilhas…; armazém e obras; transferências; alertas
5. Progresso — fases, previsto × real, fotos
6. Trabalho feito não pago — autos de medição: medido, facturado, pago; saldo do cliente
7. Pagamentos — recebimentos do cliente; pagamentos a fornecedores, trabalhadores, subempreiteiros
8. Máquinas — próprias/alugadas, obra onde estão, horas, combustível, custo de aluguer, manutenção
9. Finanças da obra — orçamento × custo real, lucro/prejuízo por obra
10. Relatórios e perfis — dono, engenheiro, encarregado (sem valores)
Extras: fotos da obra, subempreiteiros, portal do dono de obra (só leitura), importação do mapa de quantidades (Excel)

## Técnica (proposta)
Supabase (base de dados + login + ficheiros/fotos) + app web instalável (PWA) com modo offline e sincronização.
