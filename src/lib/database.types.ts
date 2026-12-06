// Vorläufig von Hand gepflegt – nach `supabase link` mit `npm run db:types` neu erzeugen.
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

type Ts = string // timestamptz als ISO-String
type Datum = string // date als "YYYY-MM-DD"

type Rolle = 'admin' | 'kolonnenfuehrer' | 'fahrer'
type ZugangArt = 'keiner' | 'email' | 'pin'
type FahrzeugArt =
  | 'pkw'
  | 'transporter'
  | 'lkw'
  | 'lof_zugmaschine'
  | 'kommunaltrecker'
  | 'radlader'
  | 'bagger'
  | 'anhaenger'
  | 'brechanlage'
  | 'sonstiges'
type FahrzeugStatus = 'aktiv' | 'werkstatt' | 'gesperrt' | 'abgemeldet'
type PruefObjekt = 'fahrzeug' | 'geraet' | 'mitarbeiter'
type FaelligkeitQuelle = 'berechnet' | 'manuell' | 'import'
type PruefErgebnis = 'ohne_maengel' | 'geringe_maengel' | 'erhebliche_maengel' | 'nicht_bestanden'

type KolonneRow = {
  id: string
  name: string
  aktiv: boolean
  erstellt_am: Ts
}

type MitarbeiterRow = {
  id: string
  user_id: string | null
  personalnummer: string | null
  vorname: string
  nachname: string
  email: string | null
  telefon: string | null
  rolle: Rolle
  ist_geschaeftsfuehrung: boolean
  kolonne_id: string | null
  zugang: ZugangArt
  aktiv: boolean
  erstellt_am: Ts
  aktualisiert_am: Ts
}

type FahrzeugRow = {
  id: string
  interne_nr: string | null
  kennzeichen: string | null
  art: FahrzeugArt
  hersteller: string | null
  modell: string | null
  fin: string | null
  erstzulassung: Datum | null
  zgm_kg: number | null
  bbh_kmh: number | null
  fs_klasse: string | null
  status: FahrzeugStatus
  gesperrt_grund: string | null
  standort: string | null
  stammfahrer_id: string | null
  kolonne_id: string | null
  km_stand: number | null
  bh_stand: number | null
  versicherung: string | null
  tankkarte: string | null
  schluessel_info: string | null
  notizen: string | null
  qr_token: string
  erstellt_am: Ts
  aktualisiert_am: Ts
}

type PruefartRow = {
  id: string
  kurzname: string
  name: string
  objekt_typ: PruefObjekt
  intervall_monate: number | null
  intervall_tage: number | null
  intervall_km: number | null
  intervall_bh: number | null
  erstintervall_monate: number | null
  monatsende: boolean
  vorlauf_tage: number
  vorlauf_km: number | null
  vorlauf_bh: number | null
  gilt_fuer_arten: FahrzeugArt[]
  zgm_min_kg: number | null
  zgm_max_kg: number | null
  bbh_min_kmh: number | null
  bbh_max_kmh: number | null
  auto_zuordnen: boolean
  beschreibung: string | null
  grundlage: string | null
  aktiv: boolean
  sortierung: number
  erstellt_am: Ts
  aktualisiert_am: Ts
}

type FahrzeugPruefartRow = {
  fahrzeug_id: string
  pruefart_id: string
  aktiv: boolean
  intervall_monate: number | null
  intervall_tage: number | null
  intervall_km: number | null
  intervall_bh: number | null
  notiz: string | null
}

type PruefungRow = {
  id: string
  fahrzeug_id: string
  pruefart_id: string
  faellig_am: Datum | null
  faellig_km: number | null
  faellig_bh: number | null
  faellig_quelle: FaelligkeitQuelle
  erledigt_am: Datum | null
  km_bei_erledigung: number | null
  bh_bei_erledigung: number | null
  pruefer: string | null
  ergebnis: PruefErgebnis | null
  maengel: string | null
  dokument_pfad: string | null
  notiz: string | null
  erstellt_von: string | null
  erledigt_von: string | null
  erstellt_am: Ts
  aktualisiert_am: Ts
}

/** Insert: Pflichtfelder bleiben Pflicht, alles mit Default/NULL optional. */
type Insert<Row, Pflicht extends keyof Row> = Pick<Row, Pflicht> & Partial<Omit<Row, Pflicht>>

export type Database = {
  __InternalSupabase: { PostgrestVersion: '13' }
  public: {
    Tables: {
      kolonnen: {
        Row: KolonneRow
        Insert: Insert<KolonneRow, 'name'>
        Update: Partial<KolonneRow>
        Relationships: []
      }
      mitarbeiter: {
        Row: MitarbeiterRow
        Insert: Insert<MitarbeiterRow, 'vorname' | 'nachname'>
        Update: Partial<MitarbeiterRow>
        Relationships: []
      }
      fahrzeuge: {
        Row: FahrzeugRow
        Insert: Insert<FahrzeugRow, 'art'>
        Update: Partial<FahrzeugRow>
        Relationships: []
      }
      pruefarten: {
        Row: PruefartRow
        Insert: Insert<PruefartRow, 'kurzname' | 'name'>
        Update: Partial<PruefartRow>
        Relationships: []
      }
      fahrzeug_pruefarten: {
        Row: FahrzeugPruefartRow
        Insert: Insert<FahrzeugPruefartRow, 'fahrzeug_id' | 'pruefart_id'>
        Update: Partial<FahrzeugPruefartRow>
        Relationships: []
      }
      pruefungen: {
        Row: PruefungRow
        Insert: Insert<PruefungRow, 'fahrzeug_id' | 'pruefart_id'>
        Update: Partial<PruefungRow>
        Relationships: []
      }
    }
    Views: {
      v_offene_fristen: {
        Row: {
          pruefung_id: string
          fahrzeug_id: string
          pruefart_id: string
          faellig_am: Datum | null
          faellig_km: number | null
          faellig_bh: number | null
          faellig_quelle: FaelligkeitQuelle
          pruefart_name: string
          pruefart_kurzname: string
          vorlauf_tage: number
          vorlauf_km: number | null
          vorlauf_bh: number | null
          interne_nr: string | null
          kennzeichen: string | null
          art: FahrzeugArt
          status: FahrzeugStatus
          km_stand: number | null
          bh_stand: number | null
          kolonne_id: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      pruefung_erledigen: {
        Args: {
          p_pruefung_id: string
          p_erledigt_am: Datum
          p_pruefer?: string | null
          p_ergebnis?: PruefErgebnis | null
          p_maengel?: string | null
          p_dokument_pfad?: string | null
          p_km?: number | null
          p_bh?: number | null
          p_naechste_faellig_am?: Datum | null
          p_naechste_faellig_km?: number | null
          p_naechste_faellig_bh?: number | null
          p_naechste_quelle?: FaelligkeitQuelle
        }
        Returns: string | null
      }
      fahrzeug_kolonne_setzen: {
        Args: { p_fahrzeug_id: string; p_kolonne_id: string | null }
        Returns: undefined
      }
    }
    Enums: {
      rolle: Rolle
      zugang_art: ZugangArt
      fahrzeug_art: FahrzeugArt
      fahrzeug_status: FahrzeugStatus
      pruef_objekt: PruefObjekt
      faelligkeit_quelle: FaelligkeitQuelle
      pruef_ergebnis: PruefErgebnis
    }
    CompositeTypes: { [_ in never]: never }
  }
}

type Public = Database['public']
export type Tables<T extends keyof Public['Tables']> = Public['Tables'][T]['Row']
export type TablesInsert<T extends keyof Public['Tables']> = Public['Tables'][T]['Insert']
export type TablesUpdate<T extends keyof Public['Tables']> = Public['Tables'][T]['Update']
export type Views<T extends keyof Public['Views']> = Public['Views'][T]['Row']
export type Enums<T extends keyof Public['Enums']> = Public['Enums'][T]
