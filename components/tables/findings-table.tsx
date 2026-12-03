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
 * A PR summary's findings table, recreated with sample content.
 *
 * The real ones name repositories and teammates, so the case study shows the
 * shape instead: what the review agent flagged, how serious it is, and what
 * happened to it. The outcome column is the point. It's what the pilot counts
 * to tell real findings from noise.
 */
export async function FindingsTable() {
  const t = (await getMessages()).diagrams.findingsTable;

  return (
    <Table aria-label={t.label}>
      <TableHeader>
        <TableRow>
          <TableHead scope="col">{t.columns.priority}</TableHead>
          <TableHead scope="col">{t.columns.finding}</TableHead>
          <TableHead scope="col">{t.columns.outcome}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {t.rows.map((row) => (
          <TableRow key={row.finding}>
            <TableCell className="align-top text-foreground">
              {row.priority}
            </TableCell>
            <TableCell className="align-top whitespace-normal text-foreground">
              {row.finding}
            </TableCell>
            <TableCell className="align-top whitespace-normal text-muted-foreground">
              {row.outcome}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
