/** Tabla en bruto: filas de celdas ya convertidas a texto. */
export type RawTable = string[][]

export type SourceKind = 'csv' | 'excel' | 'pdf'

/** Qué columna es cada cosa. Los índices se refieren a la tabla en bruto. */
export interface ColumnMapping {
  /** Fila de cabecera (‑1 si la tabla no tiene cabecera). */
  headerRow: number
  date: number
  /** Una o varias columnas de texto que se unen para formar el concepto. */
  description: number[]
  /** Columna única de importe (con signo). */
  amount?: number
  /** Alternativa a `amount`: columnas separadas de cargo y abono. */
  debit?: number
  credit?: number
  /**
   * Cómo interpretar el signo. `tal-cual`: negativo = cargo (lo normal).
   * `invertir`: el banco pone los cargos en positivo. `todo-cargos`: todos son gastos.
   */
  signMode?: 'tal-cual' | 'invertir' | 'todo-cargos'
}

export type Confidence = 'alta' | 'media' | 'baja'

export interface Transaction {
  /** Fecha en formato ISO `aaaa-mm-dd`. */
  date: string
  description: string
  /** Negativo = cargo, positivo = ingreso. */
  amount: number
}

/** Códigos de aviso. Los textos para la persona están en `i18n/es.ts`. */
export type ParseIssue =
  | 'file-too-large'
  | 'unsupported-format'
  | 'empty-file'
  | 'no-table-found'
  | 'pdf-no-text'
  | 'pdf-password'
  | 'long-period'
  | 'no-charges'
  | 'rows-skipped'

export interface ColumnSuggestion {
  mapping: ColumnMapping
  confidence: Confidence
  /** Banco reconocido por su cabecera, si lo hay. */
  bankId?: string
}
