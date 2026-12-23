import type { AccessTokenProvider } from '../auth/tokenProvider';
import type {
  AlertaEntity,
  ClienteEntity,
  FilaResumoDto,
  FraudeApiConfig,
  MockAzureTablesPayload,
  SocioEntity
} from '../types/fraude';
import { formatDateBr, formatHora } from '../utils/formatters';

export interface IFraudeDataService {
  getFilasPendentes(): Promise<FilaResumoDto[]>;
  getClientes(merchantId: string): Promise<ClienteEntity[]>;
  getQuadroSocietario(documentoCliente: string): Promise<SocioEntity[]>;
  getAlertasPorMerchant(merchantId: string): Promise<AlertaEntity[]>;
  encerrarAlertas(
    merchantId: string,
    rowKeys: string[],
    novoStatus: 'GOOD' | 'FRAUDE',
    observacoes: string
  ): Promise<void>;
  getUltimaIngestaoUtc(): Promise<string | null>;
}

const DEFAULT_CONFIG: FraudeApiConfig = {
  useMock: false,
  baseUrl: 'http://localhost:7071',
  functionKey: '',
  endpoints: {
    filas: '/api/filas',
    cliente: '/api/clientes/{merchantId}',
    socios: '/api/clientes/{documentoCliente}/socios',
    alertas: '/api/clientes/{merchantId}/alertas',
    encerrarAlertas: '/api/clientes/{merchantId}/alertas/encerrar',
    ultimaIngestao: '/api/ingestao/ultima'
  }
};

export async function loadApiConfig(): Promise<FraudeApiConfig> {
  try {
    const res = await fetch('/config.json', { cache: 'no-store' });
    if (!res.ok) return DEFAULT_CONFIG;
    const parsed = (await res.json()) as Partial<FraudeApiConfig>;
    return {
      ...DEFAULT_CONFIG,
      ...parsed,
      endpoints: {
        ...DEFAULT_CONFIG.endpoints,
        ...(parsed.endpoints ?? {})
      }
    };
  } catch {
    return DEFAULT_CONFIG;
  }
}

function validateFilaItem(raw: unknown, index: number): FilaResumoDto {
  if (!raw || typeof raw !== 'object') {
    throw new Error(`Resposta inválida de /api/filas no item #${index + 1}: objeto esperado.`);
  }
  const obj = raw as Record<string, unknown>;

  const requiredStrings = [
    'merchant_id',
    'comercio',
    'data_iso',
    'data_formatada',
    'hora_formatada'
  ] as const;

  for (const field of requiredStrings) {
    if (typeof obj[field] !== 'string' || !obj[field]) {
      throw new Error(
        `Dado ausente ou inválido do backend em /api/filas (item #${index + 1}): campo '${field}' obrigatório.`
      );
    }
  }

  if (typeof obj.alertas_pendentes !== 'number' || Number.isNaN(obj.alertas_pendentes)) {
    throw new Error(
      `Dado ausente ou inválido do backend em /api/filas (${String(obj.merchant_id)}): campo 'alertas_pendentes' deve ser numérico.`
    );
  }

  if (typeof obj.score_fraude !== 'number' || Number.isNaN(obj.score_fraude)) {
    throw new Error(
      `Dado ausente ou inválido do backend em /api/filas (${String(obj.merchant_id)}): campo 'score_fraude' (0 a 100) não retornado.`
    );
  }

  if (obj.pre_classificacao !== 'FRAUDE' && obj.pre_classificacao !== 'GOOD') {
    throw new Error(
      `Dado ausente ou inválido do backend em /api/filas (${String(obj.merchant_id)}): campo 'pre_classificacao' deve ser 'FRAUDE' ou 'GOOD'.`
    );
  }

  return obj as unknown as FilaResumoDto;
}

class HttpFraudeDataService implements IFraudeDataService {
  private readonly config: FraudeApiConfig;
  private readonly getAccessToken: AccessTokenProvider;

  constructor(config: FraudeApiConfig, getAccessToken: AccessTokenProvider) {
    this.config = config;
    this.getAccessToken = getAccessToken;
  }

  private buildUrl(template: string, paramValue?: string): string {
    const base = this.config.baseUrl.replace(/\/+$/, '');
    const encoded = paramValue ? encodeURIComponent(paramValue) : '';
    const path = paramValue
      ? template
          .replace('{merchantId}', encoded)
          .replace('{documentoCliente}', encoded)
      : template;
    return `${base}${path.startsWith('/') ? path : `/${path}`}`;
  }

  private async buildHeaders(withJsonBody = false): Promise<HeadersInit> {
    const token = await this.getAccessToken();
    const headers: Record<string, string> = {
      Authorization: `Bearer ${token}`
    };
    if (withJsonBody) {
      headers['Content-Type'] = 'application/json';
    }
    if (this.config.functionKey) {
      headers['x-functions-key'] = this.config.functionKey;
    }
    return headers;
  }

  private assertAuthorized(res: Response): void {
    if (res.status === 401 || res.status === 403) {
      throw new Error(`Acesso não autorizado pelo backend (${res.status}).`);
    }
  }

  async getFilasPendentes(): Promise<FilaResumoDto[]> {
    const res = await fetch(this.buildUrl(this.config.endpoints.filas), {
      headers: await this.buildHeaders()
    });
    this.assertAuthorized(res);
    if (!res.ok) throw new Error(`Erro ao carregar filas (${res.status})`);
    const payload: unknown = await res.json();
    if (!Array.isArray(payload)) {
      throw new Error('Resposta inválida do backend em /api/filas: esperado um array JSON.');
    }
    return payload.map((item, idx) => validateFilaItem(item, idx));
  }

  async getClientes(merchantId: string): Promise<ClienteEntity[]> {
    const res = await fetch(this.buildUrl(this.config.endpoints.cliente, merchantId), {
      headers: await this.buildHeaders()
    });
    this.assertAuthorized(res);
    if (res.status === 404) return [];
    if (!res.ok) throw new Error(`Erro ao carregar cliente (${res.status})`);
    const payload = (await res.json()) as ClienteEntity | ClienteEntity[];
    return Array.isArray(payload) ? payload : [payload];
  }

  async getQuadroSocietario(documentoCliente: string): Promise<SocioEntity[]> {
    const res = await fetch(this.buildUrl(this.config.endpoints.socios, documentoCliente), {
      headers: await this.buildHeaders()
    });
    this.assertAuthorized(res);
    if (!res.ok) throw new Error(`Erro ao carregar sócios (${res.status})`);
    return (await res.json()) as SocioEntity[];
  }

  async getAlertasPorMerchant(merchantId: string): Promise<AlertaEntity[]> {
    const res = await fetch(this.buildUrl(this.config.endpoints.alertas, merchantId), {
      headers: await this.buildHeaders()
    });
    this.assertAuthorized(res);
    if (!res.ok) throw new Error(`Erro ao carregar alertas (${res.status})`);
    return (await res.json()) as AlertaEntity[];
  }

  async encerrarAlertas(
    merchantId: string,
    rowKeys: string[],
    novoStatus: 'GOOD' | 'FRAUDE',
    observacoes: string
  ): Promise<void> {
    const res = await fetch(this.buildUrl(this.config.endpoints.encerrarAlertas, merchantId), {
      method: 'POST',
      headers: await this.buildHeaders(true),
      body: JSON.stringify({
        row_keys: rowKeys,
        novo_status: novoStatus,
        observacoes: observacoes.trim()
      })
    });
    this.assertAuthorized(res);
    if (!res.ok) throw new Error(`Erro ao encerrar alertas (${res.status})`);
  }

  async getUltimaIngestaoUtc(): Promise<string | null> {
    const res = await fetch(this.buildUrl(this.config.endpoints.ultimaIngestao), {
      headers: await this.buildHeaders()
    });
    this.assertAuthorized(res);
    if (!res.ok) return null;
    const data = (await res.json()) as { ultima_ingestao_utc?: string | null };
    return data.ultima_ingestao_utc ?? null;
  }
}

class MockFraudeDataService implements IFraudeDataService {
  private cache: MockAzureTablesPayload | null = null;

  private async ensureLoaded(): Promise<MockAzureTablesPayload> {
    if (this.cache) return this.cache;
    const res = await fetch('/data/mock_azure_tables.json');
    if (!res.ok) throw new Error('Não foi possível carregar o JSON mockado.');
    this.cache = (await res.json()) as MockAzureTablesPayload;
    return this.cache;
  }

  async getFilasPendentes(): Promise<FilaResumoDto[]> {
    const data = await this.ensureLoaded();
    const clientesMap = new Map(
      data.dados_cliente.map((c) => [c.PartitionKey, c])
    );

    const grouped = new Map<string, AlertaEntity[]>();
    for (const alerta of data.alertas_tratados) {
      if (alerta.status_tratamento !== 'AGUARDANDO_TRATAMENTO') continue;
      const list = grouped.get(alerta.PartitionKey) ?? [];
      list.push(alerta);
      grouped.set(alerta.PartitionKey, list);
    }

    const filas: FilaResumoDto[] = [];
    for (const [merchantId, alertas] of grouped.entries()) {
      const maisRecente = [...alertas].sort((a, b) =>
        `${b.data_formatada}T${b.hora_formatada}`.localeCompare(
          `${a.data_formatada}T${a.hora_formatada}`
        )
      )[0];

      const cli = clientesMap.get(merchantId);
      const scoredAlertas = alertas.filter(
        (a) => typeof a.score_fraude === 'number' && !Number.isNaN(a.score_fraude)
      );
      const maisCritico =
        scoredAlertas.length > 0
          ? scoredAlertas.reduce((best, curr) => {
              const bScore = best.score_fraude as number;
              const cScore = curr.score_fraude as number;
              if (cScore !== bScore) return cScore > bScore ? curr : best;
              return `${curr.data_formatada}T${curr.hora_formatada}` >
                `${best.data_formatada}T${best.hora_formatada}`
                ? curr
                : best;
            })
          : null;

      const score = maisCritico?.score_fraude;
      const preClass = maisCritico?.pre_classificacao;

      if (typeof score !== 'number' || (preClass !== 'FRAUDE' && preClass !== 'GOOD')) {
        throw new Error(
          `Mock inválido para merchant ${merchantId}: campos 'score_fraude' e 'pre_classificacao' são obrigatórios em alertas_tratados.`
        );
      }

      filas.push({
        merchant_id: merchantId,
        comercio: cli?.nome_comercio_merchant_id || maisRecente.comercio_desc,
        data_iso: maisRecente.data_formatada,
        data_formatada: formatDateBr(maisRecente.data_formatada),
        hora_formatada: formatHora(maisRecente.hora_formatada).slice(0, 5),
        alertas_pendentes: alertas.length,
        score_fraude: score,
        pre_classificacao: preClass
      });
    }

    return filas;
  }

  async getClientes(merchantId: string): Promise<ClienteEntity[]> {
    const data = await this.ensureLoaded();
    return data.dados_cliente.filter((c) => c.PartitionKey === merchantId);
  }

  async getQuadroSocietario(documentoCliente: string): Promise<SocioEntity[]> {
    const data = await this.ensureLoaded();
    return data.quadro_societario.filter((s) => s.PartitionKey === documentoCliente);
  }

  async getAlertasPorMerchant(merchantId: string): Promise<AlertaEntity[]> {
    const data = await this.ensureLoaded();
    return data.alertas_tratados
      .filter((a) => a.PartitionKey === merchantId)
      .sort((a, b) =>
        `${b.data_formatada}T${b.hora_formatada}`.localeCompare(
          `${a.data_formatada}T${a.hora_formatada}`
        )
      );
  }

  async encerrarAlertas(
    merchantId: string,
    rowKeys: string[],
    novoStatus: 'GOOD' | 'FRAUDE',
    observacoes: string
  ): Promise<void> {
    const data = await this.ensureLoaded();
    const target = new Set(rowKeys);
    for (const a of data.alertas_tratados) {
      if (a.PartitionKey === merchantId && target.has(a.RowKey)) {
        a.status_tratamento = novoStatus;
        a.observacoes = observacoes.trim();
      }
    }
  }

  async getUltimaIngestaoUtc(): Promise<string | null> {
    const data = await this.ensureLoaded();
    const timestamps = [
      ...data.dados_cliente.map((c) => c.timestamp_ingestao_utc),
      ...data.alertas_tratados.map((a) => a.timestamp_ingestao_utc)
    ].filter(Boolean);
    if (timestamps.length === 0) return null;
    return timestamps.sort().at(-1) ?? null;
  }
}

export function createFraudeDataService(
  config: FraudeApiConfig,
  getAccessToken: AccessTokenProvider
): IFraudeDataService {
  return config.useMock
    ? new MockFraudeDataService()
    : new HttpFraudeDataService(config, getAccessToken);
}
