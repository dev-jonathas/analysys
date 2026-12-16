const brlFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL'
});

const intFormatter = new Intl.NumberFormat('pt-BR', {
  maximumFractionDigits: 0
});

export function formatBrl(value: number | null | undefined): string {
  return brlFormatter.format(Number(value ?? 0));
}

export function formatInt(value: number | null | undefined): string {
  return intFormatter.format(Number(value ?? 0));
}

export function formatDecimal(value: number | null | undefined, decimals = 1): string {
  return Number(value ?? 0).toLocaleString('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
}

export function formatDateBr(isoDate?: string | null): string {
  if (!isoDate) return '—';
  if (!isoDate.includes('-')) return isoDate;
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function formatHora(hhmmss?: string | null): string {
  if (!hhmmss || hhmmss.length < 4) return hhmmss || '—';
  const h = hhmmss.slice(0, 2);
  const m = hhmmss.slice(2, 4);
  const s = hhmmss.length >= 6 ? `:${hhmmss.slice(4, 6)}` : '';
  return `${h}:${m}${s}`;
}

export function formatDoc(doc?: string | null): string {
  const digits = String(doc ?? '').replace(/\D/g, '');
  if (digits.length === 11) {
    return digits.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
  }
  if (digits.length === 14) {
    return digits.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
  }
  return digits || '—';
}

export function formatPhone(tel?: string | null): string {
  const digits = String(tel ?? '').replace(/\D/g, '');
  if (digits.length === 11) {
    return digits.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
  }
  if (digits.length === 10) {
    return digits.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3');
  }
  return tel || '—';
}

export function formatLocalIngestion(utcString?: string | null): string {
  if (!utcString) return '--/--/---- às --:--:--';
  const date = new Date(utcString);
  if (Number.isNaN(date.getTime())) return '--/--/---- às --:--:--';
  return date
    .toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    })
    .replace(',', ' às');
}
