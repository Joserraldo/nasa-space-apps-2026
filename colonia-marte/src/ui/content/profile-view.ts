import { PROFILE_TINTS, type Profile } from "../state/profiles";

/** Chapters that award a patch image (public/ui/v2/parche-cN.webp). */
export const PATCH_CHAPTERS = [2, 3, 4, 5] as const;

export interface ProfileView {
  id: string;
  name: string;
  tint: string;
  rank: string;
  patches: ({ src: string; label: string } | null)[];
}

type Text = (key: string, values?: Record<string, string | number>) => string;

/**
 * @param reached 0-based chapter in progress (everything before it is done)
 * @param chapterNumber the chapter number shown on the credential
 */
export function profileView(profile: Profile, reached: number, chapterNumber: number, text: Text): ProfileView {
  return {
    id: profile.id,
    name: profile.name,
    tint: PROFILE_TINTS[profile.color],
    rank: text("inicio.perfil.rango", { n: chapterNumber }),
    patches: PATCH_CHAPTERS.map(number => number - 1 < reached
      ? { src: `/ui/v2/parche-c${number}.webp`, label: text("inicio.perfil.parche", { n: number }) }
      : null),
  };
}
