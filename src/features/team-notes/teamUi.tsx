import { Button } from "../../components/ui/button";
export function TeamError({
  message,
  retry,
  label = "Coba Lagi",
}: {
  message: string;
  retry: () => void;
  label?: string;
}) {
  return (
    <div
      role="alert"
      className="rounded-lg border border-destructive/30 bg-background p-3 text-sm"
    >
      <p className="[overflow-wrap:anywhere]">{message}</p>
      <Button
        type="button"
        variant="outline"
        className="mt-2 min-h-11"
        onClick={retry}
      >
        {label}
      </Button>
    </div>
  );
}
export function TeamPagination({
  page,
  pages,
  count,
  loading,
  onChange,
}: {
  page: number;
  pages: number;
  count: number;
  loading: boolean;
  onChange: (page: number) => void;
}) {
  return (
    <nav
      aria-label="Halaman daftar"
      className="flex flex-wrap items-center justify-between gap-3 text-sm"
    >
      <span>
        {count} data · Halaman {page} dari {pages}
      </span>
      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={loading || page <= 1}
          onClick={() => onChange(page - 1)}
        >
          Sebelumnya
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={loading || page >= pages}
          onClick={() => onChange(page + 1)}
        >
          Berikutnya
        </Button>
      </div>
    </nav>
  );
}
