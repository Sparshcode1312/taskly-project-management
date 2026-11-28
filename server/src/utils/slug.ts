import crypto from 'node:crypto';

export function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);

  return base || 'workspace';
}

export async function generateUniqueSlug(
  name: string,
  exists: (candidate: string) => Promise<boolean>
): Promise<string> {
  const base = slugify(name);
  if (!(await exists(base))) {
    return base;
  }

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const suffix = crypto.randomBytes(2).toString('hex');
    const candidate = `${base}-${suffix}`;
    if (!(await exists(candidate))) {
      return candidate;
    }
  }

  return `${base}-${Date.now().toString(36)}`;
}

