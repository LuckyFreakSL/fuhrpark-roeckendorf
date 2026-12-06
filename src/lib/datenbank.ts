// Ergänzungen zu den generierten Typen (database.types.ts wird per `npm run db:types` überschrieben).
// Postgres meldet View-Spalten immer als nullable und RPC-Parameter mit Default als optional ohne null –
// hier steht, was die Datenbank tatsächlich garantiert bzw. annimmt.
import type { Database as Generiert, Enums } from './database.types'

type Public = Generiert['public']
type Fn = Public['Functions']

type OffeneFristRow = {
  pruefung_id: string
  fahrzeug_id: string
  pruefart_id: string
  faellig_am: string | null
  faellig_km: number | null
  faellig_bh: number | null
  faellig_quelle: Enums<'faelligkeit_quelle'>
  pruefart_name: string
  pruefart_kurzname: string
  vorlauf_tage: number
  vorlauf_km: number | null
  vorlauf_bh: number | null
  interne_nr: string | null
  kennzeichen: string | null
  art: Enums<'fahrzeug_art'>
  status: Enums<'fahrzeug_status'>
  km_stand: number | null
  bh_stand: number | null
  kolonne_id: string | null
}

/** Optionale RPC-Parameter dürfen auch null sein (SQL-Default ist null). */
type MitNull<T> = { [K in keyof T]: undefined extends T[K] ? Exclude<T[K], undefined> | null | undefined : T[K] }

export type Database = Omit<Generiert, 'public'> & {
  public: Omit<Public, 'Views' | 'Functions'> & {
    Views: Omit<Public['Views'], 'v_offene_fristen'> & {
      v_offene_fristen: { Row: OffeneFristRow; Relationships: [] }
    }
    Functions: Omit<Fn, 'pruefung_erledigen' | 'fahrzeug_kolonne_setzen'> & {
      pruefung_erledigen: { Args: MitNull<Fn['pruefung_erledigen']['Args']>; Returns: Fn['pruefung_erledigen']['Returns'] }
      fahrzeug_kolonne_setzen: {
        Args: { p_fahrzeug_id: string; p_kolonne_id: string | null }
        Returns: Fn['fahrzeug_kolonne_setzen']['Returns']
      }
    }
  }
}

export type Views<T extends keyof Database['public']['Views']> = Database['public']['Views'][T]['Row']
