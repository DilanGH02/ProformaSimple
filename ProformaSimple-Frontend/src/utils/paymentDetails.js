export function parsePaymentDetails(value = '') {
  const details = { sinpe: '', sinpeName: '', bank: '', account: '', holder: '', other: '' }
  const other = []

  for (const line of String(value ?? '').split(/\r?\n/)) {
    const text = line.trim()
    if (!text) continue
    const sinpe = text.match(/^SINPE M[o\u00f3]vil:\s*(.+)$/i)
    const bank = text.match(/^Banco:\s*(.+)$/i)
    const account = text.match(/^(?:IBAN|Cuenta):\s*(.+)$/i)
    const holder = text.match(/^A nombre de:\s*(.+)$/i)
    const legacyBank = text.match(/^(.+?)\s+IBAN:\s*(.+)$/i)
    const bankHeading = text.match(/^Banco\s+[^:]+$/i)
    const bareIban = text.match(/^[A-Z]{2}\d{2}[A-Z0-9 ]{11,30}$/i)

    if (sinpe && !details.sinpe) {
      const sinpeRaw = sinpe[1].trim()
      const withName = sinpeRaw.match(/^(.+?)\s*\(([^)]+)\)$/)
      if (withName) {
        details.sinpe = withName[1].trim()
        details.sinpeName = withName[2].trim()
      } else {
        details.sinpe = sinpeRaw
      }
    } else if (bank && !details.bank) details.bank = bank[1]
    else if (account && !details.account) details.account = account[1]
    else if (holder && !details.holder) details.holder = holder[1]
    else if (legacyBank && !details.bank && !details.account) {
      details.bank = legacyBank[1]
      details.account = legacyBank[2]
    } else if (bankHeading && !details.bank) details.bank = text
    else if (bareIban && !details.account) details.account = text
    else other.push(text)
  }

  details.other = other.join('\n')
  return details
}

export function formatPaymentDetails({
  sinpe = '',
  sinpeName = '',
  bank = '',
  account = '',
  holder = '',
  other = '',
}) {
  const cleanSinpe = sinpe.trim()
  const cleanSinpeName = sinpeName.trim()
  const sinpeLine = cleanSinpe
    ? cleanSinpeName
      ? `SINPE M\u00f3vil: ${cleanSinpe} (${cleanSinpeName})`
      : `SINPE M\u00f3vil: ${cleanSinpe}`
    : cleanSinpeName
      ? `SINPE M\u00f3vil: ${cleanSinpeName}`
      : ''

  return [
    sinpeLine,
    bank.trim() && 'Banco: ' + bank.trim(),
    account.trim() && 'Cuenta: ' + account.trim(),
    holder.trim() && 'A nombre de: ' + holder.trim(),
    other.trim(),
  ]
    .filter(Boolean)
    .join('\n')
}
