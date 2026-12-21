export interface FraudeApiConfig {
  useMock: boolean;
  baseUrl: string;
  functionKey: string;
  endpoints: {
    filas: string;
    cliente: string;
    socios: string;
    alertas: string;
    encerrarAlertas: string;
    ultimaIngestao: string;
  };
}

export type PreClassificacaoIa = 'FRAUDE' | 'GOOD';

export interface FilaResumoDto {
  merchantId: string;
  comercio: string;
  dataIso: string;
  dataFormatada: string;
  horaFormatada: string;
  alertasPendentes: number;
  scoreFraude?: number;
  score_fraude?: number;
  preClassificacao?: PreClassificacaoIa;
  pre_classificacao?: PreClassificacaoIa;
}

export interface ClienteEntity {
  PartitionKey: string;
  RowKey: string;
  MCC: number;
  data_cadastramento: string;
  data_nascimento_fundacao: string;
  cnae_principal: string;
  cnaes_secundarios?: string;
  endereco_CEP: string;
  endereco_bairro: string;
  endereco_cidade: string;
  endereco_complemento: string;
  endereco_estado: string;
  endereco_logradouro: string;
  endereco_numero: string;
  idade_cnpj: number;
  faturamento_medio_mes: number;
  telefone_celular: string;
  telefone_fixo: string;
  timestamp_ingestao_utc: string;
  nome_comercio_merchant_id: string;
  nome_cliente: string;
  tipo_cliente: string;
  media_3_meses_credor: number;
  media_3_meses_devedor: number;
  media_vencido_3_meses: number;
  data_referencia_bloq_antecipacao: string;
  ind_bloqueio_antecipacao: string;
  data_relac_atual?: string;
  media: number;
  desvio_padrao: number;
  mediana: number;
  valor_maximo: number;
  valor_minimo: number;
  data_valor_maximo: string;
  data_valor_minimo: string;
  percentil: number;
  resumo_contas_bib: Record<string, number>;
  score_fraude?: number;
  pre_classificacao?: PreClassificacaoIa;
}

export interface SocioEntity {
  PartitionKey: string;
  RowKey: string;
  FLAG_ADMINISTRADOR: number;
  FLAG_SOCIO_COM_IMPEDIMENTO: number;
  IMPEDIMENTOS_SOCIO: string;
  FLAG_SOCIO_PEP: number;
  FLAG_EMPRESA_COM_IMPEDIMENTO: number;
  IMPEDIMENTOS_EMPRESA: string;
  IND_PESSOA_FISCAL: string;
  NOME_SOCIO: string;
  PERCENTUAL_PARTICIPACAO: number;
  QTDE_IMPEDIMENTOS_EMPRESA: number;
  QTDE_IMPEDIMENTOS_SOCIO: number;
}

export type StatusTratamento = 'AGUARDANDO_TRATAMENTO' | 'GOOD' | 'FRAUDE';

export interface AlertaEntity {
  PartitionKey: string;
  RowKey: string;
  documento_cliente: string;
  timestamp_ingestao_utc: string;
  ID_Terminal: string;
  bandeira_cartao: string;
  regra_fast: string;
  BIN: string;
  transac_aprovada: boolean;
  entry_mode: string;
  valor_transac: number;
  data_formatada: string;
  hora_formatada: string;
  final_cartao: string;
  status_tratamento: StatusTratamento;
  observacoes: string;
  comercio_desc: string;
  score_fraude?: number;
  pre_classificacao?: PreClassificacaoIa;
}

export interface MockAzureTablesPayload {
  dados_cliente: ClienteEntity[];
  quadro_societario: SocioEntity[];
  alertas_tratados: AlertaEntity[];
}
