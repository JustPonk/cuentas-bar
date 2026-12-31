import type { Category } from "./store";

type Shape =
  | "coupe" | "martini" | "highball" | "rocks" | "balloon" | "hurricane" | "bottle"
  | "fries" | "sticks" | "wing" | "nachos" | "popcorn" | "plate";

// Se busca por palabra en el nombre; lo que no coincide usa el dibujo de su categoría.
const KNOWN: [RegExp, Shape, string][] = [
  [/pisco sour|sour/, "coupe", "#f2dc8c"],
  [/pina|colada|tequila sunrise/, "hurricane", "#ffe39a"],
  [/chilcano|moscow/, "highball", "#e9b45c"],
  [/mojito/, "highball", "#8fd18a"],
  [/cuba|ron|gaseosa|coca|cola/, "highball", "#a4573a"],
  [/limonada|limon|maracuya|chicha|jugo/, "highball", "#f0dc62"],
  [/gin|spritz|aperol|sangria|vino/, "balloon", "#9fd8e6"],
  [/margarita|martini|daiquiri|cosmo/, "martini", "#c3e07a"],
  [/whisky|negroni|old fashioned|shot/, "rocks", "#e08a35"],
  [/agua/, "bottle", "#7cc4ee"],
  [/cusquena/, "bottle", "#d9a33a"],
  [/corona/, "bottle", "#f3cf5b"],
  [/papa|yuca/, "fries", "#f7c948"],
  [/tequeno|dedito/, "sticks", "#eab464"],
  [/alita|pollo|wing/, "wing", "#d9713c"],
  [/nacho/, "nachos", "#f4bd4b"],
  [/canchita|popcorn|mani|cancha/, "popcorn", "#fff0c4"],
];
const FALLBACK: Record<Category, [Shape, string]> = {
  "Tragos": ["martini", "#f29a86"],
  "Cervezas": ["bottle", "#4f9e63"],
  "Sin alcohol": ["highball", "#f2a65a"],
  "Snacks": ["plate", "#e8955a"],
};

const glass = { fill: "rgb(255 255 255 / .07)", stroke: "#efe6f5", strokeWidth: 2, strokeLinejoin: "round", strokeLinecap: "round" } as const;
const line = { ...glass, fill: "none" } as const;

function draw(shape: Shape, c: string) {
  switch (shape) {
    case "coupe": return <>
      <path d="M11.5 16h25C35 24 30 27 24 27s-11-3-12.500-11Z" fill={c} /><path d="M11 13h26l-.5 4h-25Z" fill="#fffaf0" />
      <circle cx="21" cy="15" r="1" fill="#b5452f" /><circle cx="26" cy="15" r="1" fill="#b5452f" />
      <path d="M10 11h28c0 12-7 17-14 17S10 23 10 11Z" {...glass} /><path d="M24 28v13M16 41h16" {...line} /></>;
    case "martini": return <>
      <path d="M13.500 16h21L24 28Z" fill={c} /><path d="M8 10h32L24 28Z" {...glass} /><path d="M24 28v13M16 41h16" {...line} />
      <circle cx="37" cy="10" r="5" fill="#9ccc4f" stroke="#e9f7c4" strokeWidth="1.500" /></>;
    case "highball": return <>
      <path d="M14.600 16h18.800L31.800 40H16.200Z" fill={c} /><path d="m29 4-4 32" stroke="#ff8a66" strokeWidth="2.500" strokeLinecap="round" />
      <rect x="17.500" y="18" width="7" height="7" rx="1.500" fill="#fff" opacity=".5" transform="rotate(-10 21 21)" />
      <rect x="22" y="27" width="7" height="7" rx="1.500" fill="#fff" opacity=".35" transform="rotate(14 25 30)" />
      <path d="M14 9h20l-2 32H16Z" {...glass} /></>;
    case "rocks": return <>
      <path d="M12 25h24l-1.500 14h-21Z" fill={c} /><rect x="18" y="19" width="11" height="11" rx="2" fill="#fff" opacity=".6" transform="rotate(12 23 24)" />
      <path d="M11 14h26l-2.500 26h-21Z" {...glass} /></>;
    case "balloon": return <>
      <path d="M11.700 17h24.600C36 25 31 29 24 29s-12-4-12.300-12Z" fill={c} />
      <circle cx="28" cy="20" r="5" fill="#b9dd62" stroke="#f0fbd2" strokeWidth="1.500" /><circle cx="18" cy="22" r="1.500" fill="#fff" />
      <path d="M13 8h22c3 12-1 22-11 22S10 20 13 8Z" {...glass} /><path d="M24 30v11M16 41h16" {...line} /></>;
    case "hurricane": return <>
      <path d="M15.500 13h17C32 18 28.500 21 30 26c1.500 6-2 8-6 8s-7.500-2-6-8c1.500-5-2-8-2.500-13Z" fill={c} />
      <path d="m31 12 4-9 6 7Z" fill="#7bbf6a" /><circle cx="32" cy="10" r="3.500" fill="#e5484d" />
      <path d="M15 8h18c2 9-5 12-3 18 2 6-2 9-6 9s-8-3-6-9c2-6-5-9-3-18ZM24 35v6M17 41h14" {...glass} /></>;
    case "bottle": return <>
      <path d="M20 7h8v8c0 4 5 5 5 11v14a2 2 0 0 1-2 2H17a2 2 0 0 1-2-2V26c0-6 5-7 5-11Z" fill={c} />
      <rect x="19" y="4" width="10" height="4" rx="1.500" fill="#efe6f5" /><rect x="15" y="27" width="18" height="9" fill="#fffaf0" />
      <path d="M19 31.500h10" stroke={c} strokeWidth="2.500" strokeLinecap="round" /></>;
    case "fries": return <>
      <g stroke={c} strokeWidth="5" strokeLinecap="round"><path d="m15 24-2-12M21 24V8M27 24l1-14M33 24l3-11" /></g>
      <path d="M10 20c8 5 20 5 28 0l-4 21a2 2 0 0 1-2 1.500H16a2 2 0 0 1-2-1.500Z" fill="#e5533f" /><circle cx="24" cy="32" r="4.500" fill="#fffaf0" /></>;
    case "sticks": return <>
      <g stroke={c} strokeWidth="7" strokeLinecap="round"><path d="m12 28 14-16M20 30l14-16M28 32l10-12" /></g>
      <path d="M6 33h36c-1 6-6 9-11 9H17c-5 0-10-3-11-9Z" fill="#efe6f5" /><circle cx="24" cy="37" r="3" fill="#8fc46a" /></>;
    case "wing": return <>
      <path d="m28 28 9 9" stroke="#fffaf0" strokeWidth="5" strokeLinecap="round" /><circle cx="36" cy="40" r="3.500" fill="#fffaf0" /><circle cx="40" cy="36" r="3.500" fill="#fffaf0" />
      <path d="M31 31C24 36 12 33 9 24S14 6 23 8s14 16 8 23Z" fill={c} /><path d="M15 21c0-4 3-7 7-7" stroke="#fff" strokeOpacity=".5" strokeWidth="2.500" strokeLinecap="round" fill="none" /></>;
    case "nachos": return <>
      <g fill={c} stroke="#c98322" strokeWidth="1.500" strokeLinejoin="round"><path d="m8 28 6-17 9 15ZM40 28l-5-18-10 16ZM15 30 24 9l9 21Z" /></g>
      <circle cx="22" cy="22" r="1.700" fill="#d5432f" /><circle cx="26" cy="25" r="1.700" fill="#4f9e4a" />
      <path d="M6 28h36c0 9-7 14-18 14S6 37 6 28Z" fill="#7d5ba6" /></>;
    case "popcorn": return <>
      <g fill={c}><circle cx="15" cy="19" r="6" /><circle cx="24" cy="14" r="7" /><circle cx="33" cy="19" r="6" /><circle cx="24" cy="21" r="6" /></g>
      <path d="M10 21h28l-4 21H14Z" fill="#e5533f" /><path d="M18 21h4l.5 21h-3ZM27 21h4l-2 21h-3Z" fill="#fffaf0" /></>;
    case "plate": return <>
      <path d="M10 30c0-9 6-15 14-15s14 6 14 15Z" fill={c} /><circle cx="24" cy="12" r="3" fill="#efe6f5" />
      <path d="M17 26c0-4 3-6 6-6" stroke="#fff" strokeOpacity=".55" strokeWidth="2.500" strokeLinecap="round" fill="none" />
      <path d="M5 31h38c-1 5-5 7-9 7H14c-4 0-8-2-9-7Z" fill="#efe6f5" /></>;
  }
}

export function ProductIcon({ name, category }: { name: string; category: Category }) {
  const plain = name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  // \b evita que "ron" coincida dentro de otra palabra, como "macarrones".
  const known = KNOWN.find(([words]) => new RegExp(`\\b(${words.source})`).test(plain));
  const [shape, color] = known ? [known[1], known[2]] : FALLBACK[category];
  return <svg className="icon" viewBox="0 0 48 48" fill="none" aria-hidden="true">{draw(shape, color)}</svg>;
}

const UI = {
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5",
  pencil: "m4 20 1-5L16 4l4 4L9 19ZM14 6l4 4",
  chevron: "m6 15 6-6 6 6",
  cloud: "M7 19a5 5 0 0 1-.6-9.960A6.500 6.500 0 0 1 18.900 10.600 4.300 4.300 0 0 1 18 19Z",
  close: "M6 6l12 12M18 6 6 18",
  check: "m5 12.500 4.500 4.500L19 7.500",
};
export function Icon({ name }: { name: keyof typeof UI }) {
  return (
    <svg className="ui" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.200"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={UI[name]} /></svg>
  );
}
