import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "./ui/pagination";

interface MyPaginationProps {
  prevUrl: string | null;
  nextUrl: string | null;
  currentPage: number;
  totalPages: number;
  onNavigate: (direction: "prev" | "next" | number) => void;
}

export default function MyPagination({
  prevUrl,
  nextUrl,
  currentPage,
  totalPages,
  onNavigate,
}: MyPaginationProps) {
  // Build page number items with ellipsis for large page counts
  const items: (number | "ellipsis")[] = [];
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) items.push(i);
  } else {
    items.push(1);
    if (currentPage > 3) items.push("ellipsis");
    const start = Math.max(2, currentPage - 1);
    const end = Math.min(totalPages - 1, currentPage + 1);
    for (let i = start; i <= end; i++) items.push(i);
    if (currentPage < totalPages - 2) items.push("ellipsis");
    items.push(totalPages);
  }

  return (
    <Pagination>
      <PaginationContent className="flex gap-1">
        <PaginationItem>
          <PaginationPrevious
            href="#"
            size="lg"
            onClick={(e) => { e.preventDefault(); if (prevUrl) onNavigate("prev"); }}
            aria-disabled={!prevUrl}
            className={!prevUrl ? "pointer-events-none opacity-40" : ""}
          />
        </PaginationItem>

        {items.map((item, idx) =>
          item === "ellipsis" ? (
            <PaginationItem key={`ellipsis-${idx}`}>
              <PaginationEllipsis />
            </PaginationItem>
          ) : (
            <PaginationItem key={item}>
              <PaginationLink
                href="#"
                size="lg"
                isActive={item === currentPage}
                onClick={(e) => {
                  e.preventDefault();
                  if (item !== currentPage) onNavigate(item);
                }}
                className={item === currentPage ? "pointer-events-none" : ""}
              >
                {item}
              </PaginationLink>
            </PaginationItem>
          )
        )}

        <PaginationItem>
          <PaginationNext
            href="#"
            size="lg"
            onClick={(e) => { e.preventDefault(); if (nextUrl) onNavigate("next"); }}
            aria-disabled={!nextUrl}
            className={!nextUrl ? "pointer-events-none opacity-40" : ""}
          />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}
