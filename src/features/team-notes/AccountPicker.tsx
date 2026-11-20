import { useEffect, useId, useState } from "react";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { useStaffNotes } from "./staffNotesContext";
import { teamError, type AccountChoice, type Page } from "./teamData";
import { TeamError, TeamPagination } from "./teamUi";

export function AccountPicker({
  value,
  onChange,
  recipients = false,
  disabled = false,
}: {
  value: AccountChoice | null;
  onChange: (value: AccountChoice | null) => void;
  recipients?: boolean;
  disabled?: boolean;
}) {
  const { api } = useStaffNotes()!;
  const id = useId();
  const [search, setSearch] = useState(""),
    [page, setPage] = useState(1),
    [retry, setRetry] = useState(0);
  const [data, setData] = useState<Page<AccountChoice> | null>(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    const timer = setTimeout(() => {
      setLoading(true);
      setError("");
      void api
        .accounts(search, page, recipients)
        .then((data) => {
          if (live && api.active()) setData(data);
        })
        .catch((e) => {
          if (live && api.active()) setError(teamError(e));
        })
        .finally(() => {
          if (live && api.active()) setLoading(false);
        });
    }, 250);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [api, search, page, recipients, retry]);
  return (
    <fieldset
      disabled={disabled}
      className="min-w-0 space-y-2 rounded-lg border border-border p-3"
    >
      <legend className="px-1 text-sm font-semibold">
        {recipients ? "Penerima Staff aktif *" : "Filter penulis"}
      </legend>
      <label htmlFor={id} className="text-sm">
        {recipients ? "Cari penerima" : "Cari akun penulis"}
      </label>
      <Input
        id={id}
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          setPage(1);
        }}
        placeholder="Nama akun atau email"
      />
      {value && (
        <p className="text-sm font-medium [overflow-wrap:anywhere]">
          Terpilih: {value.username}{" "}
          <Button type="button" variant="ghost" onClick={() => onChange(null)}>
            Hapus pilihan
          </Button>
        </p>
      )}
      {loading ? (
        <p role="status" className="text-sm">
          Memuat akun…
        </p>
      ) : error ? (
        <TeamError
          message={error}
          retry={() => {
            setPage(1);
            setRetry((n) => n + 1);
          }}
        />
      ) : (
        <>
          <div className="max-h-40 space-y-1 overflow-y-auto">
            {data?.items.map((account) => (
              <Button
                key={account.id}
                type="button"
                variant={value?.id === account.id ? "secondary" : "ghost"}
                className="h-auto min-h-11 w-full justify-start whitespace-normal text-left [overflow-wrap:anywhere]"
                aria-pressed={value?.id === account.id}
                onClick={() => onChange(account)}
              >
                {account.username}
              </Button>
            ))}
            {!data?.items.length && (
              <p className="p-2 text-sm text-muted-foreground">
                Tidak ada akun yang cocok.
              </p>
            )}
          </div>
          {data && (
            <TeamPagination
              page={page}
              pages={data.pages}
              count={data.count}
              loading={loading}
              onChange={setPage}
            />
          )}
        </>
      )}
    </fieldset>
  );
}
