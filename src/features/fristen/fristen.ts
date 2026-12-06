import { ampelFuerFrist, schlechtesteAmpel, type Ampel } from '@shared/fristen/ampel.ts'
import { passtPruefart, type IntervallOverride } from '@shared/fristen/berechnung.ts'
import { tageBis, type IsoDatum } from '@shared/fristen/datum.ts'
import type { Tables } from '@/lib/database.types'

export type PruefartLite = Pick<
  Tables<'pruefarten'>,
  | 'id'
  | 'kurzname'
  | 'name'
  | 'objekt_typ'
  | 'intervall_monate'
  | 'intervall_tage'
  | 'intervall_km'
  | 'intervall_bh'
  | 'erstintervall_monate'
  | 'monatsende'
  | 'gilt_fuer_arten'
  | 'zgm_min_kg'
  | 'zgm_max_kg'
  | 'bbh_min_kmh'
  | 'bbh_max_kmh'
  | 'auto_zuordnen'
  | 'aktiv'
  | 'sortierung'
>
export type Zuordnung = Omit<Tables<'fahrzeug_pruefarten'>, 'notiz'>
type FahrzeugMerkmale = Pick<Tables<'fahrzeuge'>, 'id' | 'art' | 'zgm_kg' | 'bbh_kmh'>

export interface GeltendePruefart<P extends PruefartLite = PruefartLite> {
  pruefart: P
  quelle: 'automatisch' | 'manuell'
  override: IntervallOverride
}

/** Welche Prüfarten gelten für dieses Fahrzeug? Regeln der Prüfart + fahrzeugbezogene Zuordnungen. */
export function geltendePruefarten<P extends PruefartLite>(
  fahrzeug: FahrzeugMerkmale,
  pruefarten: readonly P[],
  zuordnungen: readonly Zuordnung[],
): GeltendePruefart<P>[] {
  const jePruefart = new Map(zuordnungen.filter((z) => z.fahrzeug_id === fahrzeug.id).map((z) => [z.pruefart_id, z]))

  return pruefarten
    .filter((p) => p.aktiv && p.objekt_typ === 'fahrzeug')
    .flatMap((p): GeltendePruefart<P>[] => {
      const z = jePruefart.get(p.id)
      const override: IntervallOverride = z
        ? { intervall_monate: z.intervall_monate, intervall_tage: z.intervall_tage, intervall_km: z.intervall_km, intervall_bh: z.intervall_bh }
        : {}
      if (z && !z.aktiv) return []
      if (p.auto_zuordnen && passtPruefart(p, fahrzeug)) return [{ pruefart: p, quelle: 'automatisch', override }]
      if (z?.aktiv) return [{ pruefart: p, quelle: 'manuell', override }]
      return []
    })
    .sort((a, b) => a.pruefart.sortierung - b.pruefart.sortierung)
}

export interface FristZeile {
  pruefung_id: string
  fahrzeug_id: string
  faellig_am: IsoDatum | null
  faellig_km: number | null
  faellig_bh: number | null
  km_stand: number | null
  bh_stand: number | null
  vorlauf_km: number | null
  vorlauf_bh: number | null
}

export type MitAmpel<T> = T & { ampel: Ampel; tageRest: number | null }

export function mitAmpel<T extends FristZeile>(zeile: T, heute: IsoDatum): MitAmpel<T> {
  const ampel = ampelFuerFrist(
    {
      faelligAm: zeile.faellig_am,
      faelligKm: zeile.faellig_km,
      faelligBh: zeile.faellig_bh,
      kmStand: zeile.km_stand,
      bhStand: zeile.bh_stand,
      vorlaufKm: zeile.vorlauf_km,
      vorlaufBh: zeile.vorlauf_bh,
    },
    heute,
  )
  return { ...zeile, ampel, tageRest: zeile.faellig_am ? tageBis(heute, zeile.faellig_am) : null }
}

export function ampelJeFahrzeug(fristen: readonly MitAmpel<FristZeile>[]): Map<string, Ampel> {
  const gruppiert = new Map<string, Ampel[]>()
  for (const f of fristen) gruppiert.set(f.fahrzeug_id, [...(gruppiert.get(f.fahrzeug_id) ?? []), f.ampel])
  return new Map([...gruppiert].map(([id, ampeln]) => [id, schlechtesteAmpel(ampeln)]))
}

/** Text wie "in 12 Tagen", "heute", "seit 3 Tagen überfällig". */
export function restText(tage: number | null): string {
  if (tage === null) return 'nach Zählerstand'
  if (tage === 0) return 'heute fällig'
  if (tage === 1) return 'morgen'
  if (tage > 1) return `in ${tage} Tagen`
  return tage === -1 ? 'seit 1 Tag überfällig' : `seit ${-tage} Tagen überfällig`
}
