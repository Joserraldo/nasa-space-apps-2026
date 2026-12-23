/** Line icons of the start screens (24x24, from docs/diseno-ui-v2/{titulo,menu-capitulos,perfil}). */
export const INICIO_ICONS = {
  play: '<path d="M7 4l14 8-14 8z" fill="currentColor" stroke="none"/>',
  list: '<path d="M4 6h16M4 12h16M4 18h10" stroke-width="2.5"/>',
  gear: '<circle cx="12" cy="12" r="3" stroke-width="2.5"/>'
    + '<path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2" stroke-width="2.5"/>',
  swap: '<path d="M7 7h11l-3-3M17 17H6l3 3" stroke-width="2.5"/>',
  check: '<path d="M5 12l5 5 9-10" stroke-width="3"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/>',
  back: '<path d="M15 6l-6 6 6 6" stroke-width="2.5"/>',
  plus: '<path d="M12 5v14M5 12h14" stroke-width="2.6"/>',
  shield: '<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  alert: '<circle cx="12" cy="12" r="9" stroke-width="2.4"/><path d="M12 7v6M12 16.5v.5" stroke-width="2.4"/>',
} as const;
