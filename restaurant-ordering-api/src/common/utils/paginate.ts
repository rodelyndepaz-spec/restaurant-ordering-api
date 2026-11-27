export interface Paginated<T> {
  page: number;
  limit: number;
  total: number;
  data: T[];
}

export function paginated<T>(
  data: T[],
  total: number,
  page: number,
  limit: number,
): Paginated<T> {
  return { page, limit, total, data };
}

export const skip = (page: number, limit: number) => (page - 1) * limit;
