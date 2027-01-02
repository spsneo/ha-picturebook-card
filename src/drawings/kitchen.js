export default {
  width: 212,
  color: 'yellow',
  /* A window takes the place of the wall cupboard. */
  swap: { window: ['<rect x="12" y="66" width="58" height="40" rx="4" class="dark"/>', '[[window 8 62 50 60]]'] },
  art: `
    [[fan 136]]
    <rect x="12" y="66" width="58" height="40" rx="4" class="dark"/>
    <rect x="74" y="66" width="40" height="22" rx="3" class="light"/>
    <path d="M74 88h40l8 14H66z" class="light"/>
    [[glow 94 128 42]]
    <rect x="12" y="162" width="134" height="60" rx="4" class="dark"/>
    <rect x="8" y="154" width="142" height="9" rx="3" class="light"/>
    <rect x="20" y="172" width="34" height="42" rx="3" class="tint"/>
    <rect x="76" y="172" width="38" height="34" rx="4" class="dark"/>
    <rect x="82" y="180" width="26" height="3" class="main"/>
    <rect x="120" y="172" width="20" height="42" rx="3" class="tint"/>
    <rect x="80" y="136" width="28" height="18" rx="4" class="pop"/>
    <rect x="74" y="140" width="40" height="4" rx="2" class="pop"/>
    <rect x="24" y="130" width="8" height="24" rx="3" class="main"/>
    <rect x="36" y="138" width="8" height="16" rx="3" class="light"/>
    <rect x="154" y="82" width="46" height="140" rx="7" class="light"/>
    <rect x="154" y="128" width="46" height="3" class="tint"/>
    <rect x="161" y="100" width="4" height="20" rx="2" class="tint"/>
    <rect x="161" y="140" width="4" height="30" rx="2" class="tint"/>
  `,
};
