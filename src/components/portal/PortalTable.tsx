import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { colors, radius } from "@/lib/theme";

export interface PortalColumn<T> {
  key: string;
  header: string;
  width?: number;
  flex?: number;
  render?: (row: T) => ReactNode;
}

interface PortalTableProps<T> {
  columns: PortalColumn<T>[];
  rows: T[];
  keyExtractor: (row: T) => string;
  emptyText?: string;
}

export default function PortalTable<T extends Record<string, unknown>>({
  columns,
  rows,
  keyExtractor,
  emptyText = "Nothing to show yet.",
}: PortalTableProps<T>) {
  return (
    <View style={styles.table}>
      <View style={styles.headerRow}>
        {columns.map((column) => (
          <View
            key={column.key}
            style={[
              styles.cell,
              column.width ? { width: column.width } : null,
              { flex: column.flex ?? 1 },
            ]}
          >
            <Text style={styles.headerText}>{column.header}</Text>
          </View>
        ))}
      </View>

      {rows.length === 0 ? (
        <View style={styles.emptyRow}>
          <Text style={styles.emptyText}>{emptyText}</Text>
        </View>
      ) : (
        rows.map((row) => (
          <View key={keyExtractor(row)} style={styles.dataRow}>
            {columns.map((column) => (
              <View
                key={column.key}
                style={[
                  styles.cell,
                  column.width ? { width: column.width } : null,
                  { flex: column.flex ?? 1 },
                ]}
              >
                {column.render ? (
                  column.render(row)
                ) : (
                  <Text style={styles.cellText} numberOfLines={2}>
                    {String(row[column.key] ?? "—")}
                  </Text>
                )}
              </View>
            ))}
          </View>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  table: {
    width: "100%",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    overflow: "hidden",
    backgroundColor: colors.surface,
  },
  headerRow: {
    flexDirection: "row",
    backgroundColor: colors.primaryTint,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  dataRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  cell: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    justifyContent: "center",
    minWidth: 0,
  },
  headerText: {
    fontSize: 11,
    fontWeight: "800",
    color: colors.muted,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  cellText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  emptyRow: {
    padding: 24,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 13,
    color: colors.subtle,
  },
});
