import type { ReactNode, SVGProps } from "react";

/**
 * Set ikon hitam-solid (gaya glyph) — rumah, surat, telepon, telepon kuno, hati, bintang, dua gaya roda
 * gigi, profil lingkaran, pengguna, keranjang, dan pencarian. Semua berukuran 24×24 dan memakai
 * `currentColor`, jadi warna & ukuran diatur lewat className (mis. `size-6 text-navy-900`).
 *
 * Dekoratif secara bawaan (`aria-hidden`); beri `aria-label` + `role="img"` bila ikon berdiri sendiri.
 */
type IconProps = Omit<SVGProps<SVGSVGElement>, "children" | "viewBox" | "xmlns">;

function Svg(props: IconProps & { children: ReactNode }) {
  const { children, ...rest } = props;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="currentColor"
      aria-hidden={rest["aria-label"] ? undefined : true}
      {...rest}
    >
      {children}
    </svg>
  );
}

/** Garis pada ikon bergaya outline-tebal (surat, keranjang, pencarian). */
const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

export function HomeSolidIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M16.6 2.8h2.6v4.4l-2.6-2.2z" />
      <path {...stroke} strokeWidth="2" d="M1.8 11.6 12 3.4l10.2 8.2" />
      <path
        fillRule="evenodd"
        d="M5 11.8 12 6.2l7 5.6V21H5zM12 9.6a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6zM10.4 15.2h3.2V21h-3.2z"
      />
      <path d="M11.3 16.4h1.4v1.8h-1.4z" />
    </Svg>
  );
}

export function MailSolidIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <rect {...stroke} x="2.2" y="4.2" width="19.6" height="15.6" strokeWidth="2.2" strokeLinejoin="miter" />
      <path {...stroke} strokeWidth="1.8" d="M2.6 4.8 12 13l9.4-8.2M2.6 19.2l6.9-7M21.4 19.2l-6.9-7" />
    </Svg>
  );
}

export function PhoneSolidIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M5 3C4 3 3 4 3 5.2 3 14.5 9.5 21 18.8 21c1.2 0 2.2-1 2.2-2v-2.5c0-.5-.3-.9-.8-1.1L16.6 14c-.5-.2-1-.1-1.3.3l-1.5 1.5c-2.3-1.1-4.5-3.3-5.6-5.6l1.5-1.5c.3-.3.5-.8.3-1.3L8.6 3.8C8.4 3.3 8 3 7.5 3z" />
    </Svg>
  );
}

export function RetroPhoneSolidIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path {...stroke} strokeWidth="3.2" d="M4.2 8.4C4.2 5.6 7.6 4.2 12 4.2s7.8 1.4 7.8 4.2" />
      <path
        fillRule="evenodd"
        d="M5.2 10.6h13.6l2.9 9c.3 1-.4 1.9-1.4 1.9H3.7c-1 0-1.7-.9-1.4-1.9zM12 12.2c-3.1 0-5.4 1.5-5.4 3.5s2.3 3.5 5.4 3.5 5.4-1.5 5.4-3.5-2.3-3.5-5.4-3.5z"
      />
      <circle cx="9.7" cy="14.6" r="0.85" />
      <circle cx="12" cy="14.2" r="0.85" />
      <circle cx="14.3" cy="14.6" r="0.85" />
      <circle cx="9.9" cy="17" r="0.85" />
      <circle cx="12" cy="17.2" r="0.85" />
      <circle cx="14.1" cy="17" r="0.85" />
    </Svg>
  );
}

export function HeartSolidIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 21.2c-.4 0-.8-.2-1.1-.5C5.4 15.9 2 12.9 2 9c0-3.1 2.4-5.5 5.5-5.5 1.8 0 3.5.8 4.5 2.2 1-1.4 2.7-2.2 4.5-2.2C19.6 3.5 22 5.9 22 9c0 3.9-3.4 6.9-8.9 11.7-.3.3-.7.5-1.1.5z" />
    </Svg>
  );
}

export function StarSolidIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
        d="M12 2.6l2.59 6.64 7.11.41-5.52 4.51L18 21.05l-6-3.85-6 3.85 1.82-6.89L2.3 9.65l7.11-.41z"
      />
    </Svg>
  );
}

/** Roda gigi dengan titik di tengah. */
export function GearRingSolidIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path
        fillRule="evenodd"
        d="M9.75 4.74L10.22 1.65L13.78 1.65L14.25 4.74L15.55 5.28L18.06 3.43L20.57 5.94L18.72 8.45L19.26 9.75L22.35 10.22L22.35 13.78L19.26 14.25L18.72 15.55L20.57 18.06L18.06 20.57L15.55 18.72L14.25 19.26L13.78 22.35L10.22 22.35L9.75 19.26L8.45 18.72L5.94 20.57L3.43 18.06L5.28 15.55L4.74 14.25L1.65 13.78L1.65 10.22L4.74 9.75L5.28 8.45L3.43 5.94L5.94 3.43L8.45 5.28ZM12 7.6a4.4 4.4 0 1 0 0 8.8 4.4 4.4 0 0 0 0-8.8z"
      />
      <circle cx="12" cy="12" r="2.2" />
    </Svg>
  );
}

/** Roda gigi dengan lubang tengah terbuka. */
export function GearSolidIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path
        fillRule="evenodd"
        d="M9.33 4.46L9.91 1.71L14.09 1.71L14.67 4.46L15.45 4.78L17.8 3.25L20.75 6.2L19.22 8.55L19.54 9.33L22.29 9.91L22.29 14.09L19.54 14.67L19.22 15.45L20.75 17.8L17.8 20.75L15.45 19.22L14.67 19.54L14.09 22.29L9.91 22.29L9.33 19.54L8.55 19.22L6.2 20.75L3.25 17.8L4.78 15.45L4.46 14.67L1.71 14.09L1.71 9.91L4.46 9.33L4.78 8.55L3.25 6.2L6.2 3.25L8.55 4.78ZM12 8.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8z"
      />
    </Svg>
  );
}

/** Profil di dalam lingkaran. */
export function UserCircleSolidIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle {...stroke} cx="12" cy="12" r="10" strokeWidth="2" />
      <circle cx="12" cy="9.4" r="3.4" />
      <path d="M5.6 18.5C6.5 15.6 9 14 12 14s5.5 1.6 6.4 4.5A9.12 9.12 0 0 1 5.6 18.5z" />
    </Svg>
  );
}

export function UserSolidIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="7.5" r="4.4" />
      <path d="M3.5 21c0-4.5 4-7.5 8.5-7.5s8.5 3 8.5 7.5z" />
    </Svg>
  );
}

export function CartSolidIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path {...stroke} strokeWidth="2" d="M1.8 3.8h3.2l2.4 11.7h12.1" />
      <path d="M6.2 6.2h15.4l-1.9 7.6H7.9z" />
      <circle cx="9.6" cy="19.8" r="1.8" />
      <circle cx="17.6" cy="19.8" r="1.8" />
    </Svg>
  );
}

export function SearchSolidIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle {...stroke} cx="10" cy="10" r="7.2" strokeWidth="2.4" />
      <path {...stroke} strokeWidth="1.4" d="M6.4 9.4a3.8 3.8 0 0 1 3-2.8" />
      <path {...stroke} strokeWidth="3.2" d="M15.6 15.6 21 21" />
    </Svg>
  );
}
