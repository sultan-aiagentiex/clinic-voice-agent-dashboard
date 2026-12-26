/** The database returns at most this many rows per request. */
const PAGE_ROWS = 1000;

type Page<Row> = PromiseLike<{ data: Row[] | null; error: Error | null }>;

/** Read every row, page by page, so that counts stay right in a busy clinic. */
export const fetchAll = async <Row>(getPage: (from: number, to: number) => Page<Row>): Promise<Row[]> => {
  const rows: Row[] = [];
  for (;;) {
    const { data, error } = await getPage(rows.length, rows.length + PAGE_ROWS - 1);
    if (error) throw error;
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE_ROWS) return rows;
  }
};

/** The phone assistant adds calls and appointments all day, so open pages reload every minute. */
export const REFRESH_MS = 60_000;
