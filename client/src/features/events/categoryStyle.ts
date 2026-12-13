import {
  RiBookOpenLine,
  RiClapperboardLine,
  RiTrophyLine,
  type RemixiconComponentType,
} from "@remixicon/react";
import type { CircleCategory } from "../../types/event.ts";

interface CategoryStyle {
  tileClass: string;
  icon: RemixiconComponentType;
}

export const CATEGORY_STYLE: Record<CircleCategory, CategoryStyle> = {
  football: { tileClass: "bg-tint-teal", icon: RiTrophyLine },
  movies: { tileClass: "bg-tint-pink", icon: RiClapperboardLine },
  books: { tileClass: "bg-tint-amber", icon: RiBookOpenLine },
};
