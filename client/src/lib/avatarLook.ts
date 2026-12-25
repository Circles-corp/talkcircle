export interface AvatarLook {
  backgroundClass: string;
  figureClass: string;
  mirrored: boolean;
}

interface AvatarColour {
  backgroundClass: string;
  figureClass: string;
}

const NAVY: AvatarColour = {
  backgroundClass: "bg-avatar-navy",
  figureClass: "bg-avatar-navy-figure",
};

export const AVATAR_COLOURS: readonly AvatarColour[] = [
  NAVY,
  { backgroundClass: "bg-avatar-teal", figureClass: "bg-avatar-teal-figure" },
  {
    backgroundClass: "bg-avatar-purple",
    figureClass: "bg-avatar-purple-figure",
  },
  { backgroundClass: "bg-avatar-rose", figureClass: "bg-avatar-rose-figure" },
  {
    backgroundClass: "bg-avatar-green",
    figureClass: "bg-avatar-green-figure",
  },
  {
    backgroundClass: "bg-avatar-amber",
    figureClass: "bg-avatar-amber-figure",
  },
  {
    backgroundClass: "bg-avatar-slate",
    figureClass: "bg-avatar-slate-figure",
  },
  { backgroundClass: "bg-avatar-rust", figureClass: "bg-avatar-rust-figure" },
];

const FNV_OFFSET_BASIS = 2166136261;
const FNV_PRIME = 16777619;

export function hashSeed(seed: string): number {
  let hash = FNV_OFFSET_BASIS;
  for (let index = 0; index < seed.length; index += 1) {
    hash ^= seed.charCodeAt(index);
    hash = Math.imul(hash, FNV_PRIME) >>> 0;
  }
  return hash >>> 0;
}

export function avatarLookFor(seed: string): AvatarLook {
  const hash = hashSeed(seed);
  const colourIndex = hash % AVATAR_COLOURS.length;
  const colour = AVATAR_COLOURS[colourIndex] ?? NAVY;
  const mirrored = Math.floor(hash / AVATAR_COLOURS.length) % 2 === 1;

  return {
    backgroundClass: colour.backgroundClass,
    figureClass: colour.figureClass,
    mirrored,
  };
}
