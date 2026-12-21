/** Today's date where the user is, as YYYY-MM-DD. */
export function todayText(now = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

/** "2 years old" from a birth date. Compares date parts as text, so time zones cannot shift it. */
export function ageText(birthDate: string, today = todayText()): string {
  const [birthYear, birthMonth, birthDay] = birthDate.split('-').map(Number)
  const [year, month, day] = today.split('-').map(Number)
  const months = (year - birthYear) * 12 + (month - birthMonth) - (day < birthDay ? 1 : 0)

  if (months < 1) return 'Under 1 month old'
  const [count, unit] = months < 12 ? [months, 'month'] : [Math.floor(months / 12), 'year']
  return `${count} ${unit}${count === 1 ? '' : 's'} old`
}
