export const getCurrencySymbol = (currency = 'USD') => {
  switch (currency.toUpperCase()) {
    case 'INR': return '₹'
    case 'EUR': return '€'
    case 'GBP': return '£'
    case 'JPY': return '¥'
    case 'AUD': return 'A$'
    case 'CAD': return 'C$'
    default: return '$'
  }
}

export const formatCurrency = (amount: number, currency?: string) => {
  const activeCurrency = currency || (typeof window !== 'undefined' ? localStorage.getItem('app_currency') || 'USD' : 'USD')
  
  const locale = 
    activeCurrency === 'INR' ? 'en-IN' :
    activeCurrency === 'EUR' ? 'de-DE' :
    activeCurrency === 'GBP' ? 'en-GB' :
    activeCurrency === 'JPY' ? 'ja-JP' : 'en-US'

  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: activeCurrency,
      minimumFractionDigits: activeCurrency === 'JPY' ? 0 : 2,
      maximumFractionDigits: activeCurrency === 'JPY' ? 0 : 2,
    }).format(amount)
  } catch {
    const symbol = getCurrencySymbol(activeCurrency)
    return `${symbol}${amount.toFixed(2)}`
  }
}

export const formatDate = (dateString: string) => {
  if (!dateString) return ''
  
  const date = new Date(dateString)
  if (isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date)
}

export const formatRelativeTime = (dateString: string) => {
  if (!dateString) return ''

  const date = new Date(dateString)
  if (isNaN(date.getTime())) return ''
  const now = new Date()
  
  // Reset time portions for accurate day calculations
  now.setHours(0, 0, 0, 0)
  const compareDate = new Date(date)
  compareDate.setHours(0, 0, 0, 0)

  const diffTime = Math.abs(now.getTime() - compareDate.getTime())
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

  if (diffDays === 0) return 'Today'
  if (diffDays === 1) return 'Yesterday'
  if (diffDays < 7) return `${diffDays} days ago`
  
  return formatDate(dateString)
}
