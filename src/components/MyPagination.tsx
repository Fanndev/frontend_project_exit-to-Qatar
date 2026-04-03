import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "./ui/pagination";

export default function MyPagination({
  items,
  prevUrl,
  nextUrl,
}: {
  items: number[];
  prevUrl: string;
  nextUrl: string;
}) {
  return (
    <Pagination>
      <PaginationContent className="felx gap-3">
        <PaginationItem>
          <PaginationPrevious href={prevUrl} size={2} />
        </PaginationItem>
        {items.map((_, index: number) => (
          <PaginationItem>
            <PaginationLink href="" size={2}>
              {index + 1}
            </PaginationLink>
          </PaginationItem>
        ))}
        <PaginationItem>
          <PaginationEllipsis />
        </PaginationItem>
        <PaginationItem>
          <PaginationNext href={nextUrl} size={2} />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}
