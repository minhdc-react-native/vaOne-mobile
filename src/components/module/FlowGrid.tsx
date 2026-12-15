import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { BottomSheet, Card, FlowTile, LinkRow } from '@/components/common';
import { getDocumentType } from '@/constants/documentTypes';
import { colors, radius, spacing } from '@/theme';
import { ChevronRight } from '@/theme/icons';
import type { FlowNode } from './flowTypes';

interface Props {
  nodes: FlowNode[];
  counts: Record<string, number | undefined>;
  loading: Record<string, boolean>;
  /** Chú thích dưới số đếm, VD: "chứng từ tháng này" */
  caption: string;
  onOpenCode: (code: string) => void;
  onTool: (node: Extract<FlowNode, { kind: 'tool' }>) => void;
}

/** Chia thành các hàng 2 ô */
const pairs = <T,>(items: T[]): T[][] => {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += 2) {
    rows.push(items.slice(i, i + 2));
  }
  return rows;
};

type ToolNode = Extract<FlowNode, { kind: 'tool' }>;
type TileNode = Exclude<FlowNode, ToolNode>;
type Segment =
  | { kind: 'tiles'; nodes: TileNode[] }
  | { kind: 'tools'; nodes: ToolNode[] };

/** Gom các nút liền nhau cùng loại (ô / dòng tool), giữ nguyên thứ tự cấu hình */
const segments = (nodes: FlowNode[]): Segment[] => {
  const out: Segment[] = [];
  for (const n of nodes) {
    const kind = n.kind === 'tool' ? 'tools' : 'tiles';
    const last = out[out.length - 1];
    if (last?.kind === kind) {
      (last.nodes as FlowNode[]).push(n);
    } else {
      out.push({ kind, nodes: [n] } as Segment);
    }
  }
  return out;
};

/**
 * Các nút nghiệp vụ của phân hệ theo đúng thứ tự cấu hình: chứng từ / submenu
 * xếp lưới 2 cột, nghiệp vụ xử lý (tool) hiện dạng dòng — xen kẽ nhau.
 * Nút có submenu hiện tổng số chứng từ của các mã con; chạm mở bảng chọn.
 */
export const FlowGrid: React.FC<Props> = ({
  nodes,
  counts,
  loading,
  caption,
  onOpenCode,
  onTool,
}) => {
  const { t } = useTranslation();
  const [menu, setMenu] = useState<Extract<FlowNode, { kind: 'menu' }> | null>(
    null,
  );

  const renderNode = (n: TileNode) => {
    if (n.kind === 'document') {
      const cfg = getDocumentType(n.code)!;
      return (
        <FlowTile
          key={n.id}
          title={t(cfg.titleKey)}
          icon={cfg.icon}
          color={cfg.color}
          tint={cfg.tint}
          count={counts[n.code]}
          countLoading={loading[n.code]}
          caption={caption}
          onPress={() => onOpenCode(n.code)}
        />
      );
    }
    const known = n.codes.map(c => counts[c]);
    const total = known.every(v => v === undefined)
      ? undefined
      : known.reduce<number>((s, v) => s + (v ?? 0), 0);
    return (
      <FlowTile
        key={n.id}
        title={t(n.titleKey)}
        icon={n.icon}
        color={n.color}
        tint={n.tint}
        count={total}
        countLoading={n.codes.some(c => loading[c])}
        caption={t('flow.subItems', { count: n.codes.length })}
        onPress={() => setMenu(n)}
      />
    );
  };

  return (
    <>
      {segments(nodes).map(seg =>
        seg.kind === 'tiles' ? (
          pairs(seg.nodes).map(row => (
            <View key={row.map(n => n.id).join('-')} style={styles.row}>
              {row.map(renderNode)}
              {/* Giữ ô cuối hàng lẻ đúng nửa chiều rộng */}
              {row.length === 1 ? <View style={styles.flex} /> : null}
            </View>
          ))
        ) : (
          // Nghiệp vụ xử lý (tool): dạng dòng, không có số đếm
          <Card key={seg.nodes[0].id} style={styles.toolCard}>
            {seg.nodes.map((n, i) => (
              <LinkRow
                key={n.id}
                title={t(n.titleKey)}
                icon={n.icon}
                color={n.color}
                tint={n.tint}
                last={i === seg.nodes.length - 1}
                onPress={() => onTool(n)}
              />
            ))}
          </Card>
        ),
      )}

      <BottomSheet
        visible={!!menu}
        onClose={() => setMenu(null)}
        title={menu ? t(menu.titleKey) : undefined}
      >
        {menu?.codes.map((code, i) => {
          const cfg = getDocumentType(code)!;
          const Icon = cfg.icon;
          return (
            <Pressable
              key={code}
              onPress={() => {
                setMenu(null);
                onOpenCode(code);
              }}
              style={({ pressed }) => [
                styles.item,
                i > 0 && styles.divider,
                pressed && styles.pressed,
              ]}
            >
              <View style={[styles.itemIcon, { backgroundColor: cfg.tint }]}>
                <Icon size={18} color={cfg.color} />
              </View>
              <Text style={styles.itemTitle} numberOfLines={2}>
                {t(cfg.titleKey)}
              </Text>
              {loading[code] ? (
                <ActivityIndicator size="small" color={cfg.color} />
              ) : (
                <Text style={[styles.itemCount, { color: cfg.color }]}>
                  {counts[code] ?? '—'}
                </Text>
              )}
              <ChevronRight size={18} color={colors.textMuted} />
            </Pressable>
          );
        })}
      </BottomSheet>
    </>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.md },
  toolCard: { marginBottom: spacing.md },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  divider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  pressed: { backgroundColor: colors.divider },
  itemIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemTitle: { flex: 1, fontSize: 15, color: colors.text },
  itemCount: {
    fontSize: 15,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    minWidth: 24,
    textAlign: 'right',
  },
});
