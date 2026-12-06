export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      fahrzeug_pruefarten: {
        Row: {
          aktiv: boolean
          fahrzeug_id: string
          intervall_bh: number | null
          intervall_km: number | null
          intervall_monate: number | null
          intervall_tage: number | null
          notiz: string | null
          pruefart_id: string
        }
        ComputedFields: never
        Insert: {
          aktiv?: boolean
          fahrzeug_id: string
          intervall_bh?: number | null
          intervall_km?: number | null
          intervall_monate?: number | null
          intervall_tage?: number | null
          notiz?: string | null
          pruefart_id: string
        }
        Update: {
          aktiv?: boolean
          fahrzeug_id?: string
          intervall_bh?: number | null
          intervall_km?: number | null
          intervall_monate?: number | null
          intervall_tage?: number | null
          notiz?: string | null
          pruefart_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fahrzeug_pruefarten_fahrzeug_id_fkey"
            columns: ["fahrzeug_id"]
            isOneToOne: false
            referencedRelation: "fahrzeuge"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fahrzeug_pruefarten_pruefart_id_fkey"
            columns: ["pruefart_id"]
            isOneToOne: false
            referencedRelation: "pruefarten"
            referencedColumns: ["id"]
          },
        ]
      }
      fahrzeuge: {
        Row: {
          aktualisiert_am: string
          art: Database["public"]["Enums"]["fahrzeug_art"]
          bbh_kmh: number | null
          bh_stand: number | null
          erstellt_am: string
          erstzulassung: string | null
          fin: string | null
          fs_klasse: string | null
          gesperrt_grund: string | null
          hersteller: string | null
          id: string
          interne_nr: string | null
          kennzeichen: string | null
          km_stand: number | null
          kolonne_id: string | null
          modell: string | null
          notizen: string | null
          qr_token: string
          schluessel_info: string | null
          stammfahrer_id: string | null
          standort: string | null
          status: Database["public"]["Enums"]["fahrzeug_status"]
          tankkarte: string | null
          versicherung: string | null
          zgm_kg: number | null
        }
        ComputedFields: never
        Insert: {
          aktualisiert_am?: string
          art: Database["public"]["Enums"]["fahrzeug_art"]
          bbh_kmh?: number | null
          bh_stand?: number | null
          erstellt_am?: string
          erstzulassung?: string | null
          fin?: string | null
          fs_klasse?: string | null
          gesperrt_grund?: string | null
          hersteller?: string | null
          id?: string
          interne_nr?: string | null
          kennzeichen?: string | null
          km_stand?: number | null
          kolonne_id?: string | null
          modell?: string | null
          notizen?: string | null
          qr_token?: string
          schluessel_info?: string | null
          stammfahrer_id?: string | null
          standort?: string | null
          status?: Database["public"]["Enums"]["fahrzeug_status"]
          tankkarte?: string | null
          versicherung?: string | null
          zgm_kg?: number | null
        }
        Update: {
          aktualisiert_am?: string
          art?: Database["public"]["Enums"]["fahrzeug_art"]
          bbh_kmh?: number | null
          bh_stand?: number | null
          erstellt_am?: string
          erstzulassung?: string | null
          fin?: string | null
          fs_klasse?: string | null
          gesperrt_grund?: string | null
          hersteller?: string | null
          id?: string
          interne_nr?: string | null
          kennzeichen?: string | null
          km_stand?: number | null
          kolonne_id?: string | null
          modell?: string | null
          notizen?: string | null
          qr_token?: string
          schluessel_info?: string | null
          stammfahrer_id?: string | null
          standort?: string | null
          status?: Database["public"]["Enums"]["fahrzeug_status"]
          tankkarte?: string | null
          versicherung?: string | null
          zgm_kg?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "fahrzeuge_kolonne_id_fkey"
            columns: ["kolonne_id"]
            isOneToOne: false
            referencedRelation: "kolonnen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fahrzeuge_stammfahrer_id_fkey"
            columns: ["stammfahrer_id"]
            isOneToOne: false
            referencedRelation: "mitarbeiter"
            referencedColumns: ["id"]
          },
        ]
      }
      kolonnen: {
        Row: {
          aktiv: boolean
          erstellt_am: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          aktiv?: boolean
          erstellt_am?: string
          id?: string
          name: string
        }
        Update: {
          aktiv?: boolean
          erstellt_am?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      mitarbeiter: {
        Row: {
          aktiv: boolean
          aktualisiert_am: string
          email: string | null
          erstellt_am: string
          id: string
          ist_geschaeftsfuehrung: boolean
          kolonne_id: string | null
          nachname: string
          personalnummer: string | null
          rolle: Database["public"]["Enums"]["rolle"]
          telefon: string | null
          user_id: string | null
          vorname: string
          zugang: Database["public"]["Enums"]["zugang_art"]
        }
        ComputedFields: never
        Insert: {
          aktiv?: boolean
          aktualisiert_am?: string
          email?: string | null
          erstellt_am?: string
          id?: string
          ist_geschaeftsfuehrung?: boolean
          kolonne_id?: string | null
          nachname: string
          personalnummer?: string | null
          rolle?: Database["public"]["Enums"]["rolle"]
          telefon?: string | null
          user_id?: string | null
          vorname: string
          zugang?: Database["public"]["Enums"]["zugang_art"]
        }
        Update: {
          aktiv?: boolean
          aktualisiert_am?: string
          email?: string | null
          erstellt_am?: string
          id?: string
          ist_geschaeftsfuehrung?: boolean
          kolonne_id?: string | null
          nachname?: string
          personalnummer?: string | null
          rolle?: Database["public"]["Enums"]["rolle"]
          telefon?: string | null
          user_id?: string | null
          vorname?: string
          zugang?: Database["public"]["Enums"]["zugang_art"]
        }
        Relationships: [
          {
            foreignKeyName: "mitarbeiter_kolonne_id_fkey"
            columns: ["kolonne_id"]
            isOneToOne: false
            referencedRelation: "kolonnen"
            referencedColumns: ["id"]
          },
        ]
      }
      pruefarten: {
        Row: {
          aktiv: boolean
          aktualisiert_am: string
          auto_zuordnen: boolean
          bbh_max_kmh: number | null
          bbh_min_kmh: number | null
          beschreibung: string | null
          erstellt_am: string
          erstintervall_monate: number | null
          gilt_fuer_arten: Database["public"]["Enums"]["fahrzeug_art"][]
          grundlage: string | null
          id: string
          intervall_bh: number | null
          intervall_km: number | null
          intervall_monate: number | null
          intervall_tage: number | null
          kurzname: string
          monatsende: boolean
          name: string
          objekt_typ: Database["public"]["Enums"]["pruef_objekt"]
          sortierung: number
          vorlauf_bh: number | null
          vorlauf_km: number | null
          vorlauf_tage: number
          zgm_max_kg: number | null
          zgm_min_kg: number | null
        }
        ComputedFields: never
        Insert: {
          aktiv?: boolean
          aktualisiert_am?: string
          auto_zuordnen?: boolean
          bbh_max_kmh?: number | null
          bbh_min_kmh?: number | null
          beschreibung?: string | null
          erstellt_am?: string
          erstintervall_monate?: number | null
          gilt_fuer_arten?: Database["public"]["Enums"]["fahrzeug_art"][]
          grundlage?: string | null
          id?: string
          intervall_bh?: number | null
          intervall_km?: number | null
          intervall_monate?: number | null
          intervall_tage?: number | null
          kurzname: string
          monatsende?: boolean
          name: string
          objekt_typ?: Database["public"]["Enums"]["pruef_objekt"]
          sortierung?: number
          vorlauf_bh?: number | null
          vorlauf_km?: number | null
          vorlauf_tage?: number
          zgm_max_kg?: number | null
          zgm_min_kg?: number | null
        }
        Update: {
          aktiv?: boolean
          aktualisiert_am?: string
          auto_zuordnen?: boolean
          bbh_max_kmh?: number | null
          bbh_min_kmh?: number | null
          beschreibung?: string | null
          erstellt_am?: string
          erstintervall_monate?: number | null
          gilt_fuer_arten?: Database["public"]["Enums"]["fahrzeug_art"][]
          grundlage?: string | null
          id?: string
          intervall_bh?: number | null
          intervall_km?: number | null
          intervall_monate?: number | null
          intervall_tage?: number | null
          kurzname?: string
          monatsende?: boolean
          name?: string
          objekt_typ?: Database["public"]["Enums"]["pruef_objekt"]
          sortierung?: number
          vorlauf_bh?: number | null
          vorlauf_km?: number | null
          vorlauf_tage?: number
          zgm_max_kg?: number | null
          zgm_min_kg?: number | null
        }
        Relationships: []
      }
      pruefungen: {
        Row: {
          aktualisiert_am: string
          bh_bei_erledigung: number | null
          dokument_pfad: string | null
          ergebnis: Database["public"]["Enums"]["pruef_ergebnis"] | null
          erledigt_am: string | null
          erledigt_von: string | null
          erstellt_am: string
          erstellt_von: string | null
          faellig_am: string | null
          faellig_bh: number | null
          faellig_km: number | null
          faellig_quelle: Database["public"]["Enums"]["faelligkeit_quelle"]
          fahrzeug_id: string
          id: string
          km_bei_erledigung: number | null
          maengel: string | null
          notiz: string | null
          pruefart_id: string
          pruefer: string | null
        }
        ComputedFields: never
        Insert: {
          aktualisiert_am?: string
          bh_bei_erledigung?: number | null
          dokument_pfad?: string | null
          ergebnis?: Database["public"]["Enums"]["pruef_ergebnis"] | null
          erledigt_am?: string | null
          erledigt_von?: string | null
          erstellt_am?: string
          erstellt_von?: string | null
          faellig_am?: string | null
          faellig_bh?: number | null
          faellig_km?: number | null
          faellig_quelle?: Database["public"]["Enums"]["faelligkeit_quelle"]
          fahrzeug_id: string
          id?: string
          km_bei_erledigung?: number | null
          maengel?: string | null
          notiz?: string | null
          pruefart_id: string
          pruefer?: string | null
        }
        Update: {
          aktualisiert_am?: string
          bh_bei_erledigung?: number | null
          dokument_pfad?: string | null
          ergebnis?: Database["public"]["Enums"]["pruef_ergebnis"] | null
          erledigt_am?: string | null
          erledigt_von?: string | null
          erstellt_am?: string
          erstellt_von?: string | null
          faellig_am?: string | null
          faellig_bh?: number | null
          faellig_km?: number | null
          faellig_quelle?: Database["public"]["Enums"]["faelligkeit_quelle"]
          fahrzeug_id?: string
          id?: string
          km_bei_erledigung?: number | null
          maengel?: string | null
          notiz?: string | null
          pruefart_id?: string
          pruefer?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pruefungen_erledigt_von_fkey"
            columns: ["erledigt_von"]
            isOneToOne: false
            referencedRelation: "mitarbeiter"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pruefungen_erstellt_von_fkey"
            columns: ["erstellt_von"]
            isOneToOne: false
            referencedRelation: "mitarbeiter"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pruefungen_fahrzeug_id_fkey"
            columns: ["fahrzeug_id"]
            isOneToOne: false
            referencedRelation: "fahrzeuge"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pruefungen_pruefart_id_fkey"
            columns: ["pruefart_id"]
            isOneToOne: false
            referencedRelation: "pruefarten"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      v_offene_fristen: {
        Row: {
          art: Database["public"]["Enums"]["fahrzeug_art"] | null
          bh_stand: number | null
          faellig_am: string | null
          faellig_bh: number | null
          faellig_km: number | null
          faellig_quelle:
            | Database["public"]["Enums"]["faelligkeit_quelle"]
            | null
          fahrzeug_id: string | null
          interne_nr: string | null
          kennzeichen: string | null
          km_stand: number | null
          kolonne_id: string | null
          pruefart_id: string | null
          pruefart_kurzname: string | null
          pruefart_name: string | null
          pruefung_id: string | null
          status: Database["public"]["Enums"]["fahrzeug_status"] | null
          vorlauf_bh: number | null
          vorlauf_km: number | null
          vorlauf_tage: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "fahrzeuge_kolonne_id_fkey"
            columns: ["kolonne_id"]
            isOneToOne: false
            referencedRelation: "kolonnen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pruefungen_fahrzeug_id_fkey"
            columns: ["fahrzeug_id"]
            isOneToOne: false
            referencedRelation: "fahrzeuge"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pruefungen_pruefart_id_fkey"
            columns: ["pruefart_id"]
            isOneToOne: false
            referencedRelation: "pruefarten"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      fahrzeug_kolonne_setzen: {
        Args: { p_fahrzeug_id: string; p_kolonne_id: string }
        Returns: undefined
      }
      ping: { Args: Record<PropertyKey, never>; Returns: number }
      pruefung_erledigen: {
        Args: {
          p_bh?: number
          p_dokument_pfad?: string
          p_ergebnis?: Database["public"]["Enums"]["pruef_ergebnis"]
          p_erledigt_am: string
          p_km?: number
          p_maengel?: string
          p_naechste_faellig_am?: string
          p_naechste_faellig_bh?: number
          p_naechste_faellig_km?: number
          p_naechste_quelle?: Database["public"]["Enums"]["faelligkeit_quelle"]
          p_pruefer?: string
          p_pruefung_id: string
        }
        Returns: string
      }
    }
    Enums: {
      faelligkeit_quelle: "berechnet" | "manuell" | "import"
      fahrzeug_art:
        | "pkw"
        | "transporter"
        | "lkw"
        | "lof_zugmaschine"
        | "kommunaltrecker"
        | "radlader"
        | "bagger"
        | "anhaenger"
        | "brechanlage"
        | "sonstiges"
      fahrzeug_status: "aktiv" | "werkstatt" | "gesperrt" | "abgemeldet"
      pruef_ergebnis:
        | "ohne_maengel"
        | "geringe_maengel"
        | "erhebliche_maengel"
        | "nicht_bestanden"
      pruef_objekt: "fahrzeug" | "geraet" | "mitarbeiter"
      rolle: "admin" | "kolonnenfuehrer" | "fahrer"
      zugang_art: "keiner" | "email" | "pin"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      faelligkeit_quelle: ["berechnet", "manuell", "import"],
      fahrzeug_art: [
        "pkw",
        "transporter",
        "lkw",
        "lof_zugmaschine",
        "kommunaltrecker",
        "radlader",
        "bagger",
        "anhaenger",
        "brechanlage",
        "sonstiges",
      ],
      fahrzeug_status: ["aktiv", "werkstatt", "gesperrt", "abgemeldet"],
      pruef_ergebnis: [
        "ohne_maengel",
        "geringe_maengel",
        "erhebliche_maengel",
        "nicht_bestanden",
      ],
      pruef_objekt: ["fahrzeug", "geraet", "mitarbeiter"],
      rolle: ["admin", "kolonnenfuehrer", "fahrer"],
      zugang_art: ["keiner", "email", "pin"],
    },
  },
} as const
