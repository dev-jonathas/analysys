# Contrato de Dados — Frontend React

Base URL configurada em `public/config.json` (padrão: `http://localhost:7071`).  
Header opcional: `x-functions-key` (quando `functionKey` estiver preenchido).

---

## Layout Global (Cabeçalho — todas as telas)

### `GET /api/ingestao/ultima`
Retorna o último timestamp de ingestão ETL em UTC.

```json
{
  "ultimaIngestaoUtc": "string (ISO 8601 UTC) | null — ex: \"2026-12-14T18:35:00.000Z\""
}
```

---

## Tela 01 — Filas Pendentes (`/`)

### `GET /api/filas`
Retorna a lista de filas com alertas em aberto (`AGUARDANDO_TRATAMENTO`).

```json
[
  {
    "merchantId": "string — ex: \"555555562\"",
    "comercio": "string — ex: \"EletroTech Comércio Digital S.A.\"",
    "dataIso": "string (yyyy-MM-dd) — ex: \"2026-12-14\"",
    "dataFormatada": "string (dd/MM/yyyy) — ex: \"14/12/2026\"",
    "horaFormatada": "string (HH:mm) — ex: \"18:24\"",
    "alertasPendentes": "number (int) — ex: 7",
    "scoreFraude": "number (0 a 100, opcional; aceita score_fraude) — ex: 92",
    "preClassificacao": "string (\"FRAUDE\" | \"GOOD\", opcional; aceita pre_classificacao) — ex: \"FRAUDE\""
  }
]
```

> Nota: se `scoreFraude` não vier em `/api/filas`, o frontend busca `score_fraude` em `GET /api/clientes/{merchantId}` como fallback.

---

## Tela 02 — Detalhamento da Fila (`/fila/:merchantId`)

### 1. `GET /api/clientes/{merchantId}`
Retorna um objeto ou um array de objetos (quando houver múltiplos CPF/CNPJ sob o mesmo `merchantId`).

```json
[
  {
    "PartitionKey": "string — ex: \"555555555\"",
    "RowKey": "string (CPF/CNPJ) — ex: \"84219034512\"",
    "MCC": "number (int) — ex: 5499",
    "data_cadastramento": "string (dd/MM/yyyy) — ex: \"14/03/2021\"",
    "data_nascimento_fundacao": "string (dd/MM/yyyy) — ex: \"22/08/1988\"",
    "cnae_principal": "string — ex: \"G4712100 — COMERCIO VAREJISTA DE CARNES\"",
    "cnaes_secundarios": "string (opcional, separado por vírgula) — ex: \"G4723700 — COMERCIO VAREJISTA DE BEBIDAS, G4729699 — COMERCIO VAREJISTA DE PRODUTOS ALIMENTICIOS\"",
    "endereco_CEP": "string — ex: \"90440010\"",
    "endereco_bairro": "string — ex: \"Mont Serrat\"",
    "endereco_cidade": "string — ex: \"Porto Alegre\"",
    "endereco_complemento": "string — ex: \"Fundos\"",
    "endereco_estado": "string — ex: \"RS\"",
    "endereco_logradouro": "string — ex: \"Avenida Brasil\"",
    "endereco_numero": "string — ex: \"1000\"",
    "idade_cnpj": "number (int; -1 para PF) — ex: 1336",
    "faturamento_medio_mes": "number (float) — ex: 150123.12",
    "telefone_celular": "string — ex: \"51991240300\"",
    "telefone_fixo": "string — ex: \"5133280300\"",
    "timestamp_ingestao_utc": "string (ISO 8601 UTC) — ex: \"2026-12-14T18:35:00.000Z\"",
    "nome_comercio_merchant_id": "string — ex: \"Casa de Carnes 3 Irmãos\"",
    "nome_cliente": "string — ex: \"Juliana dos Santos Silva\"",
    "tipo_cliente": "string (\"F\" | \"J\") — ex: \"F\"",
    "media_3_meses_credor": "number (float) — ex: 63000.12",
    "media_3_meses_devedor": "number (float) — ex: 0.0",
    "media_vencido_3_meses": "number (float) — ex: 0.0",
    "data_referencia_bloq_antecipacao": "string (dd/MM/yyyy) — ex: \"10/12/2026\"",
    "ind_bloqueio_antecipacao": "string (\"S\" | \"N\") — ex: \"S\"",
    "media": "number (float) — ex: 456.99",
    "desvio_padrao": "number (float) — ex: 297.11",
    "mediana": "number (float) — ex: 123.46",
    "valor_maximo": "number (float) — ex: 1291.23",
    "valor_minimo": "number (float) — ex: 1.99",
    "data_valor_maximo": "string (dd/MM/yyyy) — ex: \"12/12/2026\"",
    "data_valor_minimo": "string (dd/MM/yyyy) — ex: \"19/10/2026\"",
    "percentil": "number (float) — ex: 27.5",
    "resumo_contas_bib": {
      "Mastercard - débito": "number (int) — ex: 1123",
      "Visa - débito": "number (int) — ex: 221"
    },
    "score_fraude": "number (0 a 100, opcional) — ex: 68",
    "pre_classificacao": "string (\"FRAUDE\" | \"GOOD\", opcional) — ex: \"FRAUDE\""
  }
]
```

---

### 2. `GET /api/clientes/{documentoCliente}/socios`
Chamado sempre que o `RowKey` (CPF/CNPJ) selecionado muda.

```json
[
  {
    "PartitionKey": "string (CPF/CNPJ da empresa) — ex: \"33918274000142\"",
    "RowKey": "string (CPF/CNPJ do sócio) — ex: \"41209834015\"",
    "NOME_SOCIO": "string — ex: \"Roberto Mendes Castilhos\"",
    "IND_PESSOA_FISCAL": "string (\"F\" | \"J\") — ex: \"F\"",
    "PERCENTUAL_PARTICIPACAO": "number (float) — ex: 28",
    "FLAG_ADMINISTRADOR": "number (0 | 1) — ex: 1",
    "FLAG_SOCIO_PEP": "number (0 | 1) — ex: 0",
    "FLAG_SOCIO_COM_IMPEDIMENTO": "number (0 | 1) — ex: 1",
    "QTDE_IMPEDIMENTOS_SOCIO": "number (int) — ex: 2",
    "IMPEDIMENTOS_SOCIO": "string (separado por vírgula) — ex: \"Restrição cadastral interna, Protesto em cartório\"",
    "FLAG_EMPRESA_COM_IMPEDIMENTO": "number (0 | 1) — ex: 1",
    "QTDE_IMPEDIMENTOS_EMPRESA": "number (int) — ex: 2",
    "IMPEDIMENTOS_EMPRESA": "string (separado por vírgula) — ex: \"Bloqueio preventivo de liquidação, Título vencido\""
  }
]
```

---

### 3. `GET /api/clientes/{merchantId}/alertas`
Retorna todos os alertas (pendentes e encerrados) do `merchantId`.

```json
[
  {
    "PartitionKey": "string (merchantId) — ex: \"555555555\"",
    "RowKey": "string (ID do alerta) — ex: \"9001001\"",
    "documento_cliente": "string (CPF/CNPJ) — ex: \"84219034512\"",
    "comercio_desc": "string — ex: \"Casa de Carnes 3 Irmãos\"",
    "timestamp_ingestao_utc": "string (ISO 8601 UTC) — ex: \"2026-12-14T18:35:00.000Z\"",
    "ID_Terminal": "string — ex: \"88412\"",
    "bandeira_cartao": "string — ex: \"ELO DÉBITO\"",
    "BIN": "string — ex: \"650487\"",
    "final_cartao": "string — ex: \"9999\"",
    "regra_fast": "string — ex: \"50021\"",
    "entry_mode": "string — ex: \"710\"",
    "transac_aprovada": "boolean — ex: false",
    "valor_transac": "number (float) — ex: 1291.23",
    "data_formatada": "string (yyyy-MM-dd) — ex: \"2026-12-14\"",
    "hora_formatada": "string (HHmmss) — ex: \"181151\"",
    "status_tratamento": "string (\"AGUARDANDO_TRATAMENTO\" | \"GOOD\" | \"FRAUDE\") — ex: \"AGUARDANDO_TRATAMENTO\"",
    "observacoes": "string — ex: \"\""
  }
]
```

---

### 4. `POST /api/clientes/{merchantId}/alertas/encerrar`
Encerra um ou mais alertas selecionados (ou todos os pendentes pelo botão **Fechar fila**).

**Request body:**
```json
{
  "rowKeys": ["string — ex: \"9001001\"", "string — ex: \"9001002\""],
  "novoStatus": "string (\"GOOD\" | \"FRAUDE\") — ex: \"GOOD\"",
  "observacoes": "string (obrigatório, não vazio) — ex: \"Contato confirmado com o titular.\""
}
```

**Response esperado:** `204 No Content` (ou `200 OK`).
