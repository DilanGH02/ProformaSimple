export function parsePaymentDetails(value = '') {
  const details = {
    sinpeEnabled: false,
    sinpe: '',
    sinpeName: '',
    bankEnabled: false,
    bank: '',
    account: '',
    holder: '',
    checkEnabled: false,
    checkPayee: '',
    checkNote: '',
    other: '',
  }
  const other = []

  for (const line of String(value ?? '').split(/\r?\n/)) {
    const text = line.trim()
    if (!text) continue
    const sinpe = text.match(/^SINPE M[o\u00f3]vil:\s*(.+)$/i)
    const checkPayee = text.match(
      /^(?:Favor\s+(?:elaborar|emitir)\s+cheque\s+a\s+nombre\s+de|Cheque\s+a\s+nombre\s+de|Cheque):\s*(.+)$/i,
    )
    const checkNote = text.match(/^(?:C[e\u00e9]dula\s+cheque|Detalle\s+cheque):\s*(.+)$/i)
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
    } else if (checkPayee && !details.checkPayee) details.checkPayee = checkPayee[1].trim()
    else if (checkNote && !details.checkNote) details.checkNote = checkNote[1].trim()
    else if (bank && !details.bank) details.bank = bank[1].trim()
    else if (account && !details.account) details.account = account[1].trim()
    else if (holder && !details.holder) details.holder = holder[1].trim()
    else if (legacyBank && !details.bank && !details.account) {
      details.bank = legacyBank[1].trim()
      details.account = legacyBank[2].trim()
    } else if (bankHeading && !details.bank) details.bank = text
    else if (bareIban && !details.account) details.account = text
    else other.push(text)
  }

  details.other = other.join('\n')
  details.sinpeEnabled = Boolean(details.sinpe || details.sinpeName)
  details.bankEnabled = Boolean(details.bank || details.account || details.holder)
  details.checkEnabled = Boolean(details.checkPayee || details.checkNote)
  return details
}

export function formatPaymentDetails({
  sinpeEnabled,
  sinpe = '',
  sinpeName = '',
  bankEnabled,
  bank = '',
  account = '',
  holder = '',
  checkEnabled,
  checkPayee = '',
  checkNote = '',
  other = '',
}) {
  const useSinpe =
    sinpeEnabled !== undefined ? Boolean(sinpeEnabled) : Boolean(sinpe.trim() || sinpeName.trim())
  const useBank =
    bankEnabled !== undefined
      ? Boolean(bankEnabled)
      : Boolean(bank.trim() || account.trim() || holder.trim())
  const useCheck =
    checkEnabled !== undefined
      ? Boolean(checkEnabled)
      : Boolean(checkPayee.trim() || checkNote.trim())

  const cleanSinpe = sinpe.trim()
  const cleanSinpeName = sinpeName.trim()
  const sinpeLine = useSinpe
    ? cleanSinpe
      ? cleanSinpeName
        ? `SINPE M\u00f3vil: ${cleanSinpe} (${cleanSinpeName})`
        : `SINPE M\u00f3vil: ${cleanSinpe}`
      : cleanSinpeName
        ? `SINPE M\u00f3vil: ${cleanSinpeName}`
        : ''
    : ''

  const cleanBank = useBank ? bank.trim() : ''
  const cleanAccount = useBank ? account.trim() : ''
  const cleanHolder = useBank ? holder.trim() : ''
  const cleanCheckPayee = useCheck ? checkPayee.trim() : ''
  const cleanCheckNote = useCheck ? checkNote.trim() : ''

  return [
    sinpeLine,
    cleanBank && `Banco: ${cleanBank}`,
    cleanAccount && `Cuenta: ${cleanAccount}`,
    cleanHolder && `A nombre de: ${cleanHolder}`,
    cleanCheckPayee && `Cheque a nombre de: ${cleanCheckPayee}`,
    cleanCheckNote && `Detalle cheque: ${cleanCheckNote}`,
    other.trim(),
  ]
    .filter(Boolean)
    .join('\n')
}
