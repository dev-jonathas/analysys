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

class HttpFraudeDataService implements IFraudeDataService {
  private readonly config: FraudeApiConfig;

  constructor(config: FraudeApiConfig) {
    this.config = config;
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

  private buildHeaders(withJsonBody = false): HeadersInit {
    const headers: Record<string, string> = {};
    if (withJsonBody) {
      headers['Content-Type'] = 'application/json';
    }
    if (this.config.functionKey) {
      headers['x-functions-key'] = this.config.functionKey;
    }
    return headers;
  }

  async getFilasPendentes(): Promise<FilaResumoDto[]> {
    const res = await fetch(this.buildUrl(this.config.endpoints.filas), {
      headers: this.buildHeaders()
    });
    if (!res.ok) throw new Error(`Erro ao carregar filas (${res.status})`);
    const filas = (await res.json()) as FilaResumoDto[];

    // Normaliza scoreFraude/preClassificacao; caso /api/filas ainda não retorne scoreFraude,
    // enriquece a partir de DadosCliente no Azurite para funcionar imediatamente.
    return Promise.all(
      filas.map(async (f) => {
        let score = f.scoreFraude ?? f.score_fraude;
        let preClass = f.preClassificacao ?? f.pre_classificacao;

        if (score === undefined) {
          try {
            const clis = await this.getClientes(f.merchantId);
            score = clis[0]?.score_fraude;
            preClass = preClass ?? clis[0]?.pre_classificacao;
          } catch {
            // mantém fallback padrão
          }
        }

        const resolvedScore = typeof score === 'number' ? score : 0;
        const resolvedPreClass = preClass ?? (resolvedScore >= 50 ? 'FRAUDE' : 'GOOD');

        return {
          ...f,
          scoreFraude: resolvedScore,
          preClassificacao: resolvedPreClass
        };
      })
    );
  }

  async getClientes(merchantId: string): Promise<ClienteEntity[]> {
    const res = await fetch(this.buildUrl(this.config.endpoints.cliente, merchantId), {
      headers: this.buildHeaders()
    });
    if (res.status === 404) return [];
    if (!res.ok) throw new Error(`Erro ao carregar cliente (${res.status})`);
    const payload = (await res.json()) as ClienteEntity | ClienteEntity[];
    return Array.isArray(payload) ? payload : [payload];
  }

  async getQuadroSocietario(documentoCliente: string): Promise<SocioEntity[]> {
    const res = await fetch(this.buildUrl(this.config.endpoints.socios, documentoCliente), {
      headers: this.buildHeaders()
    });
    if (!res.ok) throw new Error(`Erro ao carregar sócios (${res.status})`);
    return (await res.json()) as SocioEntity[];
  }

  async getAlertasPorMerchant(merchantId: string): Promise<AlertaEntity[]> {
    const res = await fetch(this.buildUrl(this.config.endpoints.alertas, merchantId), {
      headers: this.buildHeaders()
    });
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
      headers: this.buildHeaders(true),
      body: JSON.stringify({
        rowKeys,
        novoStatus,
        observacoes: observacoes.trim()
      })
    });
    if (!res.ok) throw new Error(`Erro ao encerrar alertas (${res.status})`);
  }

  async getUltimaIngestaoUtc(): Promise<string | null> {
    const res = await fetch(this.buildUrl(this.config.endpoints.ultimaIngestao), {
      headers: this.buildHeaders()
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { ultimaIngestaoUtc?: string | null };
    return data.ultimaIngestaoUtc ?? null;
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
      const score = cli?.score_fraude ?? maisRecente.score_fraude ?? 0;
      const preClass =
        cli?.pre_classificacao ??
        maisRecente.pre_classificacao ??
        (score >= 50 ? 'FRAUDE' : 'GOOD');

      filas.push({
        merchantId,
        comercio: cli?.nome_comercio_merchant_id || maisRecente.comercio_desc,
        dataIso: maisRecente.data_formatada,
        dataFormatada: formatDateBr(maisRecente.data_formatada),
        horaFormatada: formatHora(maisRecente.hora_formatada).slice(0, 5),
        alertasPendentes: alertas.length,
        scoreFraude: score,
        preClassificacao: preClass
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

export function createFraudeDataService(config: FraudeApiConfig): IFraudeDataService {
  return config.useMock ? new MockFraudeDataService() : new HttpFraudeDataService(config);
}
