import type { Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

// Sand-beige surfaces, sea-blue accent, sunrise-orange warmth. Light mode only.
const { theme, problems } = makeColors({
  label: 'Seaside morning',
  only: 'light',
  roles: { accent: '#2c76a6', danger: '#b8432f', success: '#3f8a5a', warning: '#d9822b', pro: '#7a5a9c' },
  light: {
    gray: {
      anchors: {
        'surface-0': '#efe2c9',
        'surface-1': '#f5ebd8',
        'surface-2': '#fbf5ea',
        'text-primary': '#1f2d38',
        'text-secondary': '#41505b',
        'text-muted': '#5a6670',
      },
    },
  },
})

const SCENE_NAME = 'seaside-morning'

const card = { radius: 6, shadow: { x: 2, y: 2, blur: 0, color: '#c9ae8455' } } as const

const BASE: ThemeSetArgs = {
  colors: theme,
  overrideColorScheme: 'light',
  backdrop: { scene: SCENE_NAME, glass: { blur: 18, tint: '#fdf6ea', opacity: 0.72 } },
}

const LOOK: ThemeSetArgs = {
  ...BASE,
  style: {
    UserMessage: { ...card, backgroundColor: '#fde2c8', borderColor: '#efb27c', borderWidth: 1, color: '#2a2219', padding: 12 },
    AssistantMessage: { ...card, backgroundColor: '#fffaf1', borderColor: '#e5d3b3', borderWidth: 1, color: '#1f2d38', padding: 14 },
    ToolUse: { backgroundColor: '#f3e8d4', color: '#2f3d48', radius: 4, paddingX: 8 },
    Heading: { color: '#1f5f8a' },
  },
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))
    if (unpainted !== undefined) {
      $.ui.toast(unpainted)
    }

    let set
    try {
      set = await $.theme.set(LOOK)
    } catch (error) {
      // Older builds may not take `style`: keep the scene and colors.
      $.ui.log(String(error))
      set = await $.theme.set(BASE)
    }
    if (!set.isDrawn) {
      $.ui.status(set.reason)
    }

    return next(e)
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if ((e.surface !== 'desktop' && e.surface !== 'mobile') || e.props.scene !== SCENE_NAME) {
      return next(e)
    }
    const { Svg } = $.ui.resolve(e)

    return (
      <Svg
        source={SCENE}
        alt="Pixel-art seaside at sunrise: a low sun over gentle waves, drifting clouds and passing seagulls"
        isInteractive
      />
    )
  })
}
