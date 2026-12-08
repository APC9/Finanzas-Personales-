import type { ReviewItem } from '../review/review'
import { monthlyCost } from '../review/review'

const es2 = (n: number) => n.toFixed(2).replace('.', ',')

function csvCell(value: string): string {
  return /[;"\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value
}

export interface CsvLabels {
  headers: string[]
  periodicity: Record<ReviewItem['periodicity'], string>
  status: Record<ReviewItem['status'], string>
  yes: string
  no: string
  category: (i: ReviewItem) => string
}

/** Lista en CSV con formato español (punto y coma, coma decimal) y BOM para que Excel lea bien las tildes. */
export function toCsv(items: ReviewItem[], labels: CsvLabels): string {
  const rows = items.map((i) =>
    [i.name, labels.category(i), labels.periodicity[i.periodicity], es2(i.amount), es2(monthlyCost(i)), es2(monthlyCost(i) * 12), labels.status[i.status], i.cancel ? labels.yes : labels.no, i.lastDate ?? '']
      .map((v) => csvCell(String(v)))
      .join(';'),
  )
  return '﻿' + [labels.headers.map(csvCell).join(';'), ...rows].join('\r\n')
}

export function downloadText(filename: string, text: string, mime: string): void {
  const blob = new Blob([text], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
