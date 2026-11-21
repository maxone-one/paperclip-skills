export type Lauf = {
  projekt: string
  sitzung: string
  art: string
  start: string
  ende: string | null
  status: string
  zweck: string
  befehl: string
  summary: string
  ausgabe: string
}

declare module 'claude-code' {
  interface PluginState {
    hintergrundsicht: { laeufe: Shaped<Lauf[]>; fehler: Shaped<string> }
  }
}
