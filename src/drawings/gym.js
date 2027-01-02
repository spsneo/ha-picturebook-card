export default {
  width: 272,
  color: 'orange',
  /* A window takes the place of the mirror. */
  swap: { window: [/<rect x="18" y="62"[^]*?class="glass"\/>/, '[[window 24 62 90 66]]'] },
  art: `
    [[fan 130]]
    <rect x="18" y="62" width="104" height="66" rx="6" class="light"/>
    <rect x="23" y="67" width="94" height="56" rx="3" class="glass"/>
    [[glow 146 88 36]]
    <rect x="143" y="96" width="6" height="14" rx="2" class="dark"/>
    <circle cx="146" cy="88" r="10" class="lamp"/>
    <rect x="18" y="162" width="104" height="6" rx="3" class="dark"/>
    <rect x="18" y="198" width="104" height="6" rx="3" class="dark"/>
    <rect x="22" y="156" width="6" height="66" rx="3" class="dark"/>
    <rect x="112" y="156" width="6" height="66" rx="3" class="dark"/>
    <rect x="41" y="150" width="18" height="5" rx="1" class="dark"/>
    <rect x="34" y="142" width="9" height="20" rx="3.5" class="main"/>
    <rect x="57" y="142" width="9" height="20" rx="3.5" class="main"/>
    <rect x="81" y="150" width="18" height="5" rx="1" class="dark"/>
    <rect x="74" y="142" width="9" height="20" rx="3.5" class="light"/>
    <rect x="97" y="142" width="9" height="20" rx="3.5" class="light"/>
    <rect x="41" y="186" width="18" height="5" rx="1" class="dark"/>
    <rect x="34" y="178" width="9" height="20" rx="3.5" class="light"/>
    <rect x="57" y="178" width="9" height="20" rx="3.5" class="light"/>
    <rect x="81" y="186" width="18" height="5" rx="1" class="dark"/>
    <rect x="74" y="178" width="9" height="20" rx="3.5" class="main"/>
    <rect x="97" y="178" width="9" height="20" rx="3.5" class="main"/>
    <circle cx="146" cy="202" r="20" class="pop"/>
    <path d="M133 194q13-9 26 0M128 204q18-9 36 0" class="line"/>
    <path d="M172 206l82-8q6 0 6 6v8l-88 4z" class="dark"/>
    <rect x="178" y="214" width="10" height="8" rx="2" class="dark"/>
    <rect x="246" y="210" width="10" height="12" rx="2" class="dark"/>
    <path d="M244 200l-12-76h8l14 76z" class="main"/>
    <rect x="210" y="116" width="36" height="7" rx="3" class="dark"/>
    <rect x="226" y="100" width="26" height="18" rx="4" class="dark"/>
    <rect x="230" y="104" width="18" height="10" rx="2" class="glass"/>
    <path d="M212 121v18" class="line"/>
  `,
};
