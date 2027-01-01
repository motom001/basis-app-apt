/** The drawings of the page. Their colours and their movement come from style.css. */

/**
 * A seal whose ridges are made from the fingerprint: eight rings of five arcs, one for each of the 40 digits.
 * Another key gives another seal. It is an ornament; what counts for checking are the digits.
 */
export function seal(fingerprint, className = "") {
  const digits = [...fingerprint.replaceAll(" ", "")].map((digit) => Number.parseInt(digit, 16));
  const round = (number) => Number(number.toFixed(2));
  const rings = Array.from({ length: 8 }, (_, ring) => {
    const own = digits.slice(ring * 5, ring * 5 + 5);
    const radius = 11 + ring * 5;
    const start = own.reduce((sum, digit) => sum + digit, 0) * 7 + ring * 31;
    const point = (degrees) => {
      const angle = (degrees * Math.PI) / 180;
      return `${round(60 + radius * Math.cos(angle))} ${round(60 + radius * Math.sin(angle))}`;
    };
    const arcs = own.map((digit, index) => {
      const from = start + index * 72;
      return `M${point(from)}A${radius} ${radius} 0 0 1 ${point(from + 18 + digit * 2.4)}`;
    });
    return `<path style="--ring: ${ring}" d="${arcs.join("")}"/>`;
  });
  return `<svg class="seal ${className}" viewBox="0 0 120 120" aria-hidden="true" focusable="false"><circle class="seal__wax" cx="60" cy="60" r="58"/><g class="seal__ridges"><circle cx="60" cy="60" r="3"/>${rings.join("")}</g></svg>`;
}

/**
 * How it works: the signed list comes from the small house on the left, the package from GitHub's hall on the
 * right, and both meet at home, where apt checks them. The captions below the picture say the same.
 */
export function scene(fingerprint, t) {
  const inside = (x, y, size) =>
    seal(fingerprint).replace("<svg ", `<svg x="${x}" y="${y}" width="${size}" height="${size}" `);
  const tick = (name, x, y) =>
    `<path class="tick tick--${name}" d="M${x} ${y}l5 5 9-11" pathLength="1"/>`;
  return `<svg class="scene" viewBox="0 0 1080 250" aria-hidden="true" focusable="false">
  <path class="s-way" d="M250 150Q350 92 452 172"/>
  <g class="letter"><rect class="s-paper" x="-21" y="-28" width="42" height="54" rx="3"/><path class="s-line" d="M-13-18H13M-13-10H13M-13-2H2"/>${inside(-5, -1, 25)}</g>
  <g class="parcel"><rect class="s-gold" x="-27" y="-58" width="54" height="44" rx="3"/><path class="s-tape" d="M-6-58H6V-40H-6Z"/><text class="s-deb" x="0" y="-22" text-anchor="middle">.deb</text><path class="s-cart" d="M-34-11H34L42-34"/><circle class="s-wheel" cx="-20" cy="-5" r="5"/><circle class="s-wheel" cx="20" cy="-5" r="5"/></g>

  <g>
    <rect class="s-wall" x="112" y="116" width="136" height="134"/>
    <path class="s-shade" d="M96 118 180 54 264 118Z"/>
    <text class="s-sign" x="180" y="108" text-anchor="middle">apt</text>
    ${inside(139, 128, 82)}
    <rect class="s-shade" x="146" y="222" width="68" height="28"/>
    <path class="s-slot" d="M158 232H202"/>
  </g>

  <g>
    <rect class="s-roof" x="588" y="40" width="20" height="50"/>
    <rect class="s-home" x="446" y="108" width="188" height="142"/>
    <path class="s-roof" d="M426 110 540 24 654 110Z"/>
    <circle class="s-window" cx="540" cy="80" r="13"/>
    <rect class="s-screen" x="462" y="122" width="156" height="98" rx="7"/>
    <text class="s-type" x="474" y="145">$ apt upgrade</text>
    <text class="s-type" x="474" y="174">${t.list}</text>${tick("list", 590, 170)}
    <text class="s-type" x="474" y="201">${t.parcel}</text>${tick("parcel", 590, 197)}
    <path class="s-foot" d="M540 220V236M514 237H566"/>
  </g>

  <g>
    <path class="s-hall-roof" d="M782 128Q900 48 1018 128Z"/>
    <rect class="s-hall" x="794" y="126" width="212" height="124"/>
    <text class="s-sign" x="900" y="120" text-anchor="middle">GitHub</text>
    <rect class="s-dark" x="828" y="146" width="144" height="104"/>
    <path class="s-shutter" d="M828 152H972M828 160H972"/>
    <rect class="s-gold" x="840" y="210" width="44" height="40" rx="2"/><rect class="s-gold" x="888" y="210" width="44" height="40" rx="2"/><rect class="s-gold" x="862" y="168" width="44" height="40" rx="2"/><rect class="s-gold s-gold--dim" x="936" y="218" width="28" height="32" rx="2"/>
    <path class="s-tape" d="M857 210h10v14h-10ZM905 210h10v14h-10ZM879 168h10v14h-10Z"/>
  </g>
</svg>`;
}
