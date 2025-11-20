export interface FilterOptions {
  page?: number;
  limit?: number;
  maxLimit?: number;
  search?: string;
  pattern?: string;
  sortBy?: string;
  sortOrder?: "ASC" | "DESC";
}

export interface PaginationResult<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export function createFilterQuery(options: FilterOptions) {
  const {
    page = 1,
    limit = 10,
    maxLimit = 100,
    search,
    pattern,
    sortBy = "id",
    sortOrder = "ASC",
  } = options;

  const safeLimit = Math.min(limit, maxLimit);
  const offset = (page - 1) * safeLimit;

  return {
    skip: offset,
    take: safeLimit,
    order: { [sortBy]: sortOrder },
    where: buildWhereClause(search, pattern),
  };
}

function buildWhereClause(search?: string, pattern?: string) {
  const whereClause: any = {};

  if (search) {
    whereClause.phoneNumber = { $like: `%${search}%` };
  }

  if (pattern) {
    whereClause.phoneNumber = { $regexp: convertPatternToRegex(pattern) };
  }

  return whereClause;
}

export function convertPatternToRegex(pattern: string): string {
  const patterns: { [key: string]: string } = {
    "0-9": "^[0-9]+$",
    "a-z": "^[a-z]+$",
    "A-Z": "^[A-Z]+$",
    "a-zA-Z": "^[a-zA-Z]+$",
    "0-9a-z": "^[0-9a-z]+$",
    "0-9A-Z": "^[0-9A-Z]+$",
    "0-9a-zA-Z": "^[0-9a-zA-Z]+$",
  };

  return patterns[pattern] || pattern;
}

export function createPaginationResult<T>(
  data: T[],
  total: number,
  page: number,
  limit: number
): PaginationResult<T> {
  const totalPages = Math.ceil(total / limit);

  return {
    data,
    pagination: {
      page,
      limit,
      total,
      totalPages,
    },
  };
}

export function validateFilterOptions(options: FilterOptions): FilterOptions {
  return {
    page: Math.max(1, options.page || 1),
    limit: Math.max(1, Math.min(options.limit || 10, options.maxLimit || 100)),
    maxLimit: options.maxLimit || 100,
    search: options.search?.trim(),
    pattern: options.pattern,
    sortBy: options.sortBy || "id",
    sortOrder: ["ASC", "DESC"].includes(options.sortOrder || "ASC")
      ? options.sortOrder
      : "ASC",
  };
}

export type RawQueryValue = string | string[] | undefined;

export type ParsedFilter = {
  field: string;
  op: "eq" | "ne" | "like" | "in";
  value: string | string[];
};

export type ParsedSort = Record<string, "ASC" | "DESC">;

export interface ListQueryInput {
  page?: RawQueryValue;
  limit?: RawQueryValue;
  all?: RawQueryValue;
  filter?: RawQueryValue;
  sort?: RawQueryValue;
  maxLimit?: number;
}

export interface ParsedListQuery {
  page: number;
  limit: number;
  all: boolean;
  offset?: number;
  filters: ParsedFilter[];
  sorts: ParsedSort;
}

const toArray = (v: RawQueryValue): string[] => {
  if (Array.isArray(v)) return v.filter(Boolean);
  if (typeof v === "string" && v.length > 0) return [v];
  return [];
};

const toBoolean = (v: RawQueryValue): boolean => {
  if (Array.isArray(v)) return v.length > 0 && toBoolean(v[0]);
  if (typeof v === "string")
    return ["1", "true", "yes"].includes(v.toLowerCase());
  return false;
};

const toNumber = (v: RawQueryValue, fallback: number): number => {
  if (Array.isArray(v)) return toNumber(v[0], fallback);
  if (typeof v === "string") {
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? n : fallback;
  }
  return fallback;
};

export function parseFilters(raw: RawQueryValue): ParsedFilter[] {
  const parts = toArray(raw);
  const results: ParsedFilter[] = [];

  for (const p of parts) {
    // Support: field:op:value | field=value | field:in:a,b,c
    if (p.includes(":")) {
      const [field, opRaw, valueRaw] = p.split(":");
      if (!field || !opRaw) continue;
      const op = (opRaw.toLowerCase() as ParsedFilter["op"]) || "eq";
      if (op === "in") {
        const values = (valueRaw || "").split(",").filter(Boolean);
        if (values.length) results.push({ field, op, value: values });
        continue;
      }
      if (typeof valueRaw === "string" && valueRaw.length > 0) {
        results.push({
          field,
          op: ["eq", "ne", "like"].includes(op) ? op : "eq",
          value: valueRaw,
        });
      }
      continue;
    }
    if (p.includes("=")) {
      const [field, value] = p.split("=");
      if (field && value) results.push({ field, op: "eq", value });
    }
  }
  return results;
}

export function parseSorts(raw: RawQueryValue): ParsedSort {
  const parts = toArray(raw);
  const order: ParsedSort = {};
  for (const p of parts) {
    const [field, dirRaw] = p.split(":");
    if (!field) continue;
    const dir = (dirRaw || "ASC").toUpperCase();
    order[field] = dir === "DESC" ? "DESC" : "ASC";
  }
  return order;
}

export function parseListQuery(input: ListQueryInput): ParsedListQuery {
  const maxLimit = input.maxLimit ?? 100;
  const page = Math.max(1, toNumber(input.page, 1));
  const limitRaw = Math.max(1, toNumber(input.limit, 10));
  const limit = Math.min(limitRaw, maxLimit);
  const all = toBoolean(input.all);
  const filters = parseFilters(input.filter);
  const sorts = parseSorts(input.sort);

  return {
    page,
    limit,
    all,
    offset: all ? undefined : (page - 1) * limit,
    filters,
    sorts,
  };
}

// Helper to map ParsedListQuery to TypeORM find options pieces.
export function toFindOptionsFromParsed(parsed: ParsedListQuery) {
  const options: any = {
    order: parsed.sorts,
  };
  if (!parsed.all) {
    options.skip = parsed.offset;
    options.take = parsed.limit;
  }
  return options;
}
