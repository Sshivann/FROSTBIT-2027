export type WishCategory = 'christmas' | 'newyear';
export type WishStamp = 'sleigh' | 'tree' | 'snowman' | 'fireworks';

export interface HolidayWish {
  id: string;
  author: string;
  location: string;
  message: string;
  category: WishCategory;
  stamp: WishStamp;
  createdAt: string;
  isUserCreated?: boolean;
}

export interface WishInput {
  author: string;
  location: string;
  message: string;
  category: WishCategory;
  stamp: WishStamp;
}

export interface WishValidationResult {
  valid: boolean;
  errors: {
    author?: string;
    message?: string;
  };
}

export const SEED_WISHES: HolidayWish[] = [
  {
    id: 'seed-1',
    author: 'Mina Lindholm',
    location: 'Helsinki',
    message: 'Wishing everyone warm cocoa, quiet snowfalls, and bright pixel stars all December long.',
    category: 'christmas',
    stamp: 'sleigh',
    createdAt: 'Dec 10',
  },
  {
    id: 'seed-2',
    author: 'Devon Reyes',
    location: 'Toronto',
    message: 'Here is to bold adventures, kind neighbors, and midnight fireworks welcoming the new year!',
    category: 'newyear',
    stamp: 'fireworks',
    createdAt: 'Dec 11',
  },
  {
    id: 'seed-3',
    author: 'Hana Takahashi',
    location: 'Sapporo',
    message: 'May your Christmas tree glow bright and every gift wrapped under it bring a genuine smile.',
    category: 'christmas',
    stamp: 'tree',
    createdAt: 'Dec 11',
  },
  {
    id: 'seed-4',
    author: 'Mateo Silva',
    location: 'Zurich',
    message: 'Cheers to fresh notebooks, snowy mountain walks, and a joyful, healthy year ahead.',
    category: 'newyear',
    stamp: 'snowman',
    createdAt: 'Dec 12',
  },
];

export const VALID_WISH_CATEGORIES: ReadonlySet<WishCategory> = new Set(['christmas', 'newyear']);
export const VALID_WISH_STAMPS: ReadonlySet<WishStamp> = new Set([
  'sleigh',
  'tree',
  'snowman',
  'fireworks',
]);
export const MAX_STORED_WISHES = 50;

export function sanitizeWishCategory(value: unknown): WishCategory {
  return typeof value === 'string' && VALID_WISH_CATEGORIES.has(value as WishCategory)
    ? (value as WishCategory)
    : 'christmas';
}

export function sanitizeWishStamp(value: unknown): WishStamp {
  return typeof value === 'string' && VALID_WISH_STAMPS.has(value as WishStamp)
    ? (value as WishStamp)
    : 'sleigh';
}

export function validateWishInput(input: WishInput): WishValidationResult {
  const errors: WishValidationResult['errors'] = {};
  const author = input.author.trim();
  const message = input.message.trim();

  if (author.length < 2) {
    errors.author = 'Please enter your name (at least 2 characters).';
  } else if (author.length > 40) {
    errors.author = 'Name must be 40 characters or fewer.';
  }

  if (message.length < 6) {
    errors.message = 'Write a holiday wish of at least 6 characters.';
  } else if (message.length > 220) {
    errors.message = 'Please keep your wish under 220 characters.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function createWish(input: WishInput, now: Date = new Date()): HolidayWish {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const dateLabel = `${months[now.getMonth()]} ${now.getDate()}`;
  const cleanLocation = input.location.trim().slice(0, 32);
  return {
    id: `wish-${now.getTime()}-${Math.random().toString(36).slice(2, 7)}`,
    author: input.author.trim().slice(0, 40),
    location: cleanLocation || 'North Pole',
    message: input.message.trim().slice(0, 220),
    category: sanitizeWishCategory(input.category),
    stamp: sanitizeWishStamp(input.stamp),
    createdAt: dateLabel,
    isUserCreated: true,
  };
}

/**
 * Safely validates untrusted JSON parsed from localStorage against strict field types,
 * allowlists, length limits, and total entry caps.
 */
export function sanitizeStoredWishes(parsed: unknown): HolidayWish[] {
  if (!Array.isArray(parsed)) return [];
  const safe: HolidayWish[] = [];
  for (const item of parsed) {
    if (safe.length >= MAX_STORED_WISHES) break;
    if (typeof item !== 'object' || item === null) continue;
    const rec = item as Record<string, unknown>;
    if (
      typeof rec.id !== 'string' ||
      typeof rec.author !== 'string' ||
      typeof rec.message !== 'string'
    ) {
      continue;
    }
    const author = rec.author.trim().slice(0, 40);
    const message = rec.message.trim().slice(0, 220);
    if (author.length < 2 || message.length < 6) continue;

    const location =
      typeof rec.location === 'string' && rec.location.trim()
        ? rec.location.trim().slice(0, 32)
        : 'North Pole';
    const createdAt =
      typeof rec.createdAt === 'string' && rec.createdAt.trim()
        ? rec.createdAt.trim().slice(0, 20)
        : 'Dec';

    safe.push({
      id: rec.id.slice(0, 64),
      author,
      location,
      message,
      category: sanitizeWishCategory(rec.category),
      stamp: sanitizeWishStamp(rec.stamp),
      createdAt,
      isUserCreated: rec.isUserCreated === true,
    });
  }
  return safe;
}

export function filterWishes(wishes: HolidayWish[], filter: 'all' | WishCategory): HolidayWish[] {
  if (filter === 'all') return wishes;
  return wishes.filter((w) => w.category === filter);
}

export function removeWishById(wishes: HolidayWish[], id: string): HolidayWish[] {
  return wishes.filter((w) => w.id !== id);
}
