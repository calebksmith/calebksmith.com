import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/cksui";
import { getMessages } from "@/lib/i18n/server";

/**
 * What Review Desk offered, beside where the team already had it.
 *
 * The case study's evidence in one place: every row but the first already
 * lived in GitHub, an agent chat, or the team's own conventions. The first
 * row is the one thing testers valued in the extension itself.
 */
export async function ReviewDeskOverlap() {
  const t = (await getMessages()).diagrams.reviewDeskOverlap;

  return (
    <Table aria-label={t.label}>
      <TableHeader>
        <TableRow>
          <TableHead scope="col">{t.columns.offered}</TableHead>
          <TableHead scope="col">{t.columns.existing}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {t.rows.map((row) => (
          <TableRow key={row.offered}>
            <TableCell className="align-top whitespace-normal text-foreground">
              {row.offered}
            </TableCell>
            <TableCell className="align-top whitespace-normal text-muted-foreground">
              {row.existing}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
