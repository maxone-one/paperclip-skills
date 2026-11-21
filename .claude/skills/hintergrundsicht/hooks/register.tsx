import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { Lauf } from '../types'

const PANE = 'hintergrundsicht'
// Wird beim Verteilen (bin/hintergrundsicht-verteilen.py) je Projekt eingesetzt, genau dieser Name zählt.
const PROJEKT = 'paperclip-skills'
const SKRIPT = '"$HOME/.claude/bin/hintergrundlaeufe.py"'

const laeufe = atom({ plugin: 'hintergrundsicht', key: 'laeufe' } as const, [], {
  shape: 'laeufe-1',
})
const fehler = atom({ plugin: 'hintergrundsicht', key: 'fehler' } as const, '', {
  shape: 'fehler-1',
})

const hhmm = (s: string | null) => (s ? s.slice(11, 16) : '')

async function laden($: any) {
  try {
    const r = await $.process.run(['sh', '-c', `python3 ${SKRIPT} --stunden 24 --json`])
    if (r.exitCode !== 0) {
      await update($, fehler, () => `Skript endete mit ${r.exitCode}`)
      return
    }
    const liste = (JSON.parse(r.stdout) as Lauf[]).filter(l => l.projekt === PROJEKT)
    await update($, laeufe, () => liste.slice(-60).reverse())
    await update($, fehler, () => '')
  } catch (err) {
    await update($, fehler, () => String(err))
  }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'hintergrund',
      description: 'Alle Hintergrundläufe aller Projekte im Seitenfenster zeigen',
    })
    void $.ui.open({ id: PANE, title: 'Hintergrundläufe' })
    void laden($)
    void $.clock.every(10000, () => laden($))
    return next(e)
  })

  on('command.run', { command: 'hintergrund' }, async $ => {
    await $.ui.open({ id: PANE, title: 'Hintergrundläufe' })
    void laden($)
    return { text: 'Seitenfenster Hintergrundläufe geöffnet.' }
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text } = $.ui.resolve(e)
    const liste = await read($, laeufe)
    const fehl = await read($, fehler)
    const raum = Math.max(1, Math.floor(((e.viewport?.rows ?? 30) - 3) / 3))
    const laufend = liste.filter(l => l.status === 'läuft').length
    return (
      <Box flexDirection="column">
        <Text bold>
          {PROJEKT}: {laufend} laufen, {liste.length} in 24 Stunden
        </Text>
        {fehl !== '' && <Text color="red">{fehl}</Text>}
        {liste.length === 0 && <Text dimColor>Keine Hintergrundläufe.</Text>}
        {liste.slice(0, raum).map(l => (
          <Box flexDirection="column">
            <Text color={l.status === 'läuft' ? 'yellow' : l.status === 'completed' ? 'green' : 'red'}>
              {hhmm(l.start)} {l.status} {l.sitzung.slice(0, 6)}
            </Text>
            <Text>{(l.zweck || l.befehl).slice(0, 70)}</Text>
            <Text dimColor>{l.ausgabe ? l.ausgabe.split('/').pop() : ''}</Text>
          </Box>
        ))}
      </Box>
    )
  })
}
