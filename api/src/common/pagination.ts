import type { FilterQuery, SortOrder } from "mongoose";

export type CursorPayload = {
  sortValue: string;
  id: string;
};

export function encodeCursor(payload: CursorPayload) {
  return Buffer.from(JSON.stringify(payload)).toString("base64url");
}

export function decodeCursor(cursor: string): CursorPayload | null {
  try {
    const parsed = JSON.parse(Buffer.from(cursor, "base64url").toString("utf8")) as CursorPayload;
    if (!parsed?.id || !parsed?.sortValue) return null;
    return parsed;
  } catch {
    return null;
  }
}

type CursorListOptions = {
  model: {
    find: (filter: FilterQuery<unknown>) => {
      sort: (sort: Record<string, SortOrder>) => {
        limit: (n: number) => { lean: () => Promise<Record<string, unknown>[]> };
      };
    };
  };
  filter: FilterQuery<unknown>;
  sortField: string;
  limit: number;
  cursor?: string;
  sortDirection?: "asc" | "desc";
};

export type CursorPage<T> = {
  items: T[];
  nextCursor: string | null;
  hasMore: boolean;
};

export async function cursorPaginate<T extends Record<string, unknown>>({
  model,
  filter,
  sortField,
  limit,
  cursor,
  sortDirection = "desc",
}: CursorListOptions): Promise<CursorPage<T>> {
  const query = { ...filter } as FilterQuery<unknown>;
  const sortOrder: SortOrder = sortDirection === "desc" ? -1 : 1;
  const op = sortDirection === "desc" ? "$lt" : "$gt";

  if (cursor) {
    const decoded = decodeCursor(cursor);
    if (decoded) {
      const sortValue =
        sortField === "createdAt" ? new Date(decoded.sortValue) : decoded.sortValue;
      Object.assign(query, {
        $or: [
          { [sortField]: { [op]: sortValue } },
          { [sortField]: sortValue, _id: { [op]: decoded.id } },
        ],
      });
    }
  }

  const items = (await model
    .find(query)
    .sort({ [sortField]: sortOrder, _id: sortOrder })
    .limit(limit + 1)
    .lean()) as T[];

  const hasMore = items.length > limit;
  const page = hasMore ? items.slice(0, limit) : items;
  const last = page[page.length - 1];

  const nextCursor =
    hasMore && last
      ? encodeCursor({
          sortValue:
            sortField === "createdAt"
              ? new Date(String(last[sortField])).toISOString()
              : String(last[sortField]),
          id: String(last._id),
        })
      : null;

  return { items: page, nextCursor, hasMore };
}
