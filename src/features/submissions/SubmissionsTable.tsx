import type { SubmissionListItem } from "@shared/api";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDateTime } from "./format";
import { StatusTag } from "./StatusTag";

const columns = [
  "Manuscript #",
  "Title",
  "Status",
  "Created",
  "Last updated",
  "Actions",
];
const cellClass = "px-3 first:pl-7 last:pr-7";

function DateCell({ value }: { value: string }) {
  return (
    <TableCell className={cellClass}>
      <time dateTime={value}>{formatDateTime(value)}</time>
    </TableCell>
  );
}

/** Shows placeholder rows until there are items. */
export function SubmissionsTable({ items }: { items?: SubmissionListItem[] }) {
  return (
    <Table aria-labelledby="submissions-heading" className="text-[0.9375rem]">
      <TableHeader className="bg-gray-50">
        <TableRow className="hover:bg-transparent">
          {columns.map((column) => (
            <TableHead
              key={column}
              scope="col"
              className={`${cellClass} h-11 text-[0.8125rem] tracking-wide text-muted-foreground uppercase`}
            >
              {column}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {items
          ? items.map((item) => (
              <TableRow key={item.id} className="h-18">
                <TableCell className={`${cellClass} text-muted-foreground`}>
                  {item.manuscriptNumber}
                </TableCell>
                <TableCell
                  className={`${cellClass} min-w-56 font-medium wrap-anywhere whitespace-normal`}
                >
                  {item.title || "Untitled submission"}
                </TableCell>
                <TableCell className={cellClass}>
                  <StatusTag status={item.status} />
                </TableCell>
                <DateCell value={item.createdAt} />
                <DateCell value={item.updatedAt} />
                <TableCell className={cellClass}>
                  <Button
                    asChild
                    variant="outline"
                    className="h-9.5 bg-card px-4.5"
                  >
                    <Link
                      to={`/submissions/${item.id}/edit`}
                      aria-label={`Edit ${item.manuscriptNumber}`}
                    >
                      Edit
                    </Link>
                  </Button>
                </TableCell>
              </TableRow>
            ))
          : Array.from({ length: 6 }, (_, row) => (
              <TableRow key={row} aria-hidden className="h-18">
                {columns.map((column) => (
                  <TableCell key={column} className={cellClass}>
                    <Skeleton className="h-4 w-full min-w-14 bg-gray-200" />
                  </TableCell>
                ))}
              </TableRow>
            ))}
      </TableBody>
    </Table>
  );
}
