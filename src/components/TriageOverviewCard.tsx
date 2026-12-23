import { useMemo, useState } from 'react';
import type { AlertaEntity, ClienteEntity, SocioEntity } from '../types/fraude';
import { formatBrl, formatDecimal, formatHora } from '../utils/formatters';

export interface TriageCriterio {
  texto: string;
  meta?: string;
}

export interface TriagemIaData {
  preClassificacao: 'FRAUDE' | 'GOOD';
  criterios: TriageCriterio[];
  overviewTexto: string;
}

interface Props {
  cliente: ClienteEntity;
  socios: SocioEntity[];
  alertas: AlertaEntity[];
  pendentesCount: number;
  dadosIa?: TriagemIaData | null;
  onFecharFila: (statusSugerido: 'GOOD' | 'FRAUDE', overviewTexto: string) => void;
  onCopied: () => void;
}

function buildDerivedCriteriosAndOverview(
  preClassificacao: 'FRAUDE' | 'GOOD',
  cliente: ClienteEntity,
  socios: SocioEntity[],
  alertas: AlertaEntity[]
): { criterios: TriageCriterio[]; overviewTexto: string } {
  const criterios: TriageCriterio[] = [];

  const empImp = socios.find((s) => s.FLAG_EMPRESA_COM_IMPEDIMENTO === 1);
  if (empImp) {
    criterios.push({
      texto: 'Empresa com impedimento cadastral ativo',
      meta: `(${empImp.QTDE_IMPEDIMENTOS_EMPRESA} ${empImp.QTDE_IMPEDIMENTOS_EMPRESA === 1 ? 'ocorrência' : 'ocorrências'})`
    });
  }

  const sociosComImp = socios.filter((s) => s.FLAG_SOCIO_COM_IMPEDIMENTO === 1).length;
  if (sociosComImp > 0) {
    criterios.push({
      texto: 'Impedimentos no quadro societário',
      meta: `(${sociosComImp} ${sociosComImp === 1 ? 'sócio' : 'sócios'})`
    });
  }

  if (cliente.ind_bloqueio_antecipacao === 'S') {
    criterios.push({
      texto: 'Bloqueio de antecipação de recebíveis ativo',
      meta: cliente.data_referencia_bloq_antecipacao
        ? `(desde ${cliente.data_referencia_bloq_antecipacao})`
        : undefined
    });
  }

  if (cliente.idade_cnpj > 0 && cliente.idade_cnpj < 180) {
    criterios.push({
      texto: 'CNPJ recente',
      meta: `(${cliente.idade_cnpj} dias de abertura)`
    });
  }

  const pendentes = alertas.filter((a) => a.status_tratamento === 'AGUARDANDO_TRATAMENTO');
  const baseAlertas = pendentes.length > 0 ? pendentes : alertas;

  const maxValorAlerta = baseAlertas.reduce((max, a) => Math.max(max, a.valor_transac), 0);
  if (cliente.media > 0 && maxValorAlerta >= cliente.media * 2.5) {
    const ratio = maxValorAlerta / cliente.media;
    criterios.push({
      texto: `Transação ${formatDecimal(ratio, 1)}x acima da média dos últimos 90 dias`,
      meta: `(${formatBrl(maxValorAlerta)})`
    });
  }

  const negadasCount = baseAlertas.filter((a) => !a.transac_aprovada).length;
  if (negadasCount >= 2) {
    criterios.push({
      texto: 'Múltiplas tentativas negadas na fila',
      meta: `(${negadasCount} transações)`
    });
  }

  const foraHorario = baseAlertas.filter((a) => {
    const hh = Number((a.hora_formatada ?? '').slice(0, 2));
    return !Number.isNaN(hh) && (hh < 6 || hh >= 22);
  });
  if (foraHorario.length > 0) {
    const horas = foraHorario.map((a) => formatHora(a.hora_formatada).slice(0, 5));
    criterios.push({
      texto: 'Compras fora do horário típico',
      meta: `(${horas[horas.length - 1]} – ${horas[0]})`
    });
  }

  if (criterios.length === 0) {
    criterios.push({
      texto: 'Pico pontual de alertas dentro do perfil histórico',
      meta: `(${baseAlertas.length} ${baseAlertas.length === 1 ? 'alerta' : 'alertas'})`
    });
    if (cliente.percentil > 0) {
      criterios.push({
        texto: 'Distribuição de valores compatível com os últimos 90 dias',
        meta: `(percentil ${formatDecimal(cliente.percentil, 1)}%)`
      });
    }
  }

  const overviewTexto =
    preClassificacao === 'FRAUDE'
      ? `A fila foi pré-classificada como FRAUDE pela convergência de sinais cadastrais e comportamentais críticos em ${cliente.nome_comercio_merchant_id}. Foram identificados ${criterios.length} critérios de atenção relevantes — incluindo apontamentos cadastrais/societários ou desvios expressivos frente à média histórica de 90 dias (${formatBrl(cliente.media)}) — recomendando revisão rigorosa antes da liberação.`
      : `A fila foi pré-classificada como GOOD. Apesar dos alertas gerados em ${cliente.nome_comercio_merchant_id}, o estabelecimento não apresenta convergência crítica de risco cadastral e mantém comportamento transacional compatível com o histórico dos últimos 90 dias (média de ${formatBrl(cliente.media)} e faturamento médio mensal de ${formatBrl(cliente.faturamento_medio_mes)}).`;

  return {
    criterios: criterios.slice(0, 4),
    overviewTexto
  };
}

function pickMostCriticalAlert(alertas: AlertaEntity[]): AlertaEntity | null {
  const pendentes = alertas.filter((a) => a.status_tratamento === 'AGUARDANDO_TRATAMENTO');
  const pool = pendentes.length > 0 ? pendentes : alertas;
  const scored = pool.filter(
    (a) => typeof a.score_fraude === 'number' && !Number.isNaN(a.score_fraude)
  );
  if (scored.length === 0) return null;

  return scored.reduce((best, curr) => {
    const bestScore = best.score_fraude as number;
    const currScore = curr.score_fraude as number;
    if (currScore !== bestScore) return currScore > bestScore ? curr : best;
    return `${curr.data_formatada}T${curr.hora_formatada}` >
      `${best.data_formatada}T${best.hora_formatada}`
      ? curr
      : best;
  });
}

export function TriageOverviewCard({
  cliente,
  socios,
  alertas,
  pendentesCount,
  dadosIa,
  onFecharFila,
  onCopied
}: Props) {
  const [copied, setCopied] = useState(false);

  const mostCriticalAlert = useMemo(() => pickMostCriticalAlert(alertas), [alertas]);
  const preClassificacao = dadosIa?.preClassificacao ?? mostCriticalAlert?.pre_classificacao;
  const isValidPreClass = preClassificacao === 'FRAUDE' || preClassificacao === 'GOOD';

  const triagem = useMemo<TriagemIaData | null>(() => {
    if (!isValidPreClass) return null;
    if (dadosIa) return dadosIa;
    const { criterios, overviewTexto } = buildDerivedCriteriosAndOverview(
      preClassificacao,
      cliente,
      socios,
      alertas
    );
    return {
      preClassificacao,
      criterios,
      overviewTexto
    };
  }, [dadosIa, isValidPreClass, preClassificacao, cliente, socios, alertas]);

  if (!triagem) {
    return (
      <section
        className="triage-card triage-card--fraud"
        aria-label="Erro na Triagem Inteligente"
      >
        <div className="px-5 py-4 flex items-center justify-between gap-3">
          <div>
            <p
              className="ds-font-label-small uppercase tracking-wider"
              style={{ color: 'var(--ds-color-dialog-error)' }}
            >
              Triagem Inteligente indisponível
            </p>
            <p
              className="ds-font-caption mt-1"
              style={{ color: 'var(--ds-color-text-subnormal)' }}
            >
              Campos obrigatórios <strong>score_fraude</strong> e{' '}
              <strong>pre_classificacao</strong> (&apos;FRAUDE&apos; ou &apos;GOOD&apos;) não
              retornados nos alertas desta fila pelo backend.
            </p>
          </div>
        </div>
      </section>
    );
  }

  const isFraud = triagem.preClassificacao === 'FRAUDE';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(triagem.overviewTexto);
      setCopied(true);
      onCopied();
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignora caso clipboard não esteja disponível
    }
  };

  return (
    <section
      className={`triage-card ${isFraud ? 'triage-card--fraud' : 'triage-card--good'}`}
      aria-label="Triagem Inteligente da Fila"
    >
      {/* Cabeçalho */}
      <header className="triage-card__header">
        <div className="triage-card__title-group">
          <h2 className="triage-card__heading ds-font-label-small uppercase tracking-wider">
            <svg
              className="triage-card__heading-icon"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 2L2 7l10 5 10-5-10-5z" />
              <path d="M2 17l10 5 10-5" />
              <path d="M2 12l10 5 10-5" />
            </svg>
            Triagem Inteligente
          </h2>
          <span className="triage-card__badge">
            <span className="triage-card__badge-dot" aria-hidden="true" />
            Pré-classificação: {triagem.preClassificacao}
          </span>
        </div>

        <button
          type="button"
          disabled={pendentesCount === 0}
          onClick={() => onFecharFila(triagem.preClassificacao, triagem.overviewTexto)}
          className="ds-btn-primary inline-flex items-center gap-1.5 text-xs"
          title={
            pendentesCount > 0
              ? `Encerrar ${pendentesCount} alertas pendentes como ${triagem.preClassificacao}`
              : 'Não há alertas pendentes nesta fila'
          }
        >
          <svg
            className="w-3.5 h-3.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
          {pendentesCount > 0 ? 'Fechar fila' : 'Fila encerrada'}
        </button>
      </header>

      {/* Corpo em 2 colunas */}
      <div className="triage-card__body">
        {/* Coluna Esquerda: Critérios de atenção */}
        <div className="triage-card__col triage-card__col--criteria">
          <div className="triage-card__col-header">
            <div className="triage-card__col-title-wrap">
              <span
                className="ds-font-caption font-bold uppercase tracking-wider"
                style={{ color: 'var(--ds-color-text-subnormal)' }}
              >
                Critérios de atenção
              </span>
              <span className="triage-card__count ds-font-caption font-bold tabular-nums">
                {triagem.criterios.length}
              </span>
            </div>
          </div>

          <ul className="triage-card__criteria-list">
            {triagem.criterios.map((item, idx) => (
              <li
                key={`${idx}-${item.texto}`}
                className="triage-card__criteria-item ds-font-text-small"
              >
                <span className="triage-card__criteria-dot" aria-hidden="true" />
                <span>
                  {item.texto}
                  {item.meta && (
                    <span className="triage-card__criteria-meta ds-font-caption tabular-nums">
                      {item.meta}
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Coluna Direita: Overview da IA */}
        <div className="triage-card__col triage-card__col--overview">
          <div className="triage-card__col-header">
            <span
              className="ds-font-caption font-bold uppercase tracking-wider"
              style={{ color: 'var(--ds-color-text-subnormal)' }}
            >
              Overview da IA
            </span>
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="triage-card__copy-btn"
              title={copied ? 'Copiado!' : 'Copiar overview'}
              aria-label="Copiar overview da IA"
            >
              {copied ? (
                <svg
                  className="w-4 h-4"
                  style={{ color: 'var(--ds-color-dialog-success)' }}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              ) : (
                <svg
                  className="w-4 h-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                </svg>
              )}
            </button>
          </div>

          <p className="triage-card__overview-text ds-font-text-small">
            {triagem.overviewTexto.split(/(FRAUDE|GOOD)/).map((part, idx) =>
              part === 'FRAUDE' || part === 'GOOD' ? (
                <strong key={idx}>{part}</strong>
              ) : (
                <span key={idx}>{part}</span>
              )
            )}
          </p>

          <p
            className="mt-auto pt-2.5 flex items-center gap-1.5 ds-font-caption"
            style={{
              borderTop: 'var(--ds-border-01) var(--ds-color-ui-divider)',
              color: 'var(--ds-color-text-subnormal)'
            }}
          >
            <svg
              className="w-3.5 h-3.5 shrink-0"
              style={{ color: 'var(--ds-color-text-placeholder)' }}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="16" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12.01" y2="8" />
            </svg>
            <span>
              Análise gerada por IA e pode conter erros. Valide as informações antes de encerrar a fila.
            </span>
          </p>
        </div>
      </div>
    </section>
  );
}
