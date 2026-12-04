import type { IconType } from '@/theme/icons';

/**
 * 1 nút trên sơ đồ luồng nghiệp vụ của phân hệ (web: nodes trong <module>-config.ts).
 * - document: 1 mã chứng từ -> mở thẳng danh sách
 * - menu:     nút có submenu (web: data.children) -> mở bảng chọn mã con
 * - tool:     nghiệp vụ xử lý (tính giá, tính khấu hao...) — mở `route` nếu đã làm
 */
export type FlowNode =
  | { id: string; kind: 'document'; code: string }
  | {
      id: string;
      kind: 'menu';
      titleKey: string;
      icon: IconType;
      color: string;
      tint: string;
      codes: string[];
    }
  | {
      id: string;
      kind: 'tool';
      titleKey: string;
      icon: IconType;
      color: string;
      tint: string;
      /** Không khai báo = luôn hiển thị */
      permission?: string;
      /** Màn công cụ trên mobile (screens/tools). Không có = "sắp có" */
      route?: string;
      routeParams?: Record<string, unknown>;
    };

/** Lọc theo quyền: bỏ mã không được xem, bỏ menu rỗng, bỏ tool thiếu quyền */
export const filterFlowNodes = (
  nodes: FlowNode[],
  canViewCode: (code: string) => boolean,
  can: (permission?: string) => boolean,
): FlowNode[] =>
  nodes.flatMap<FlowNode>(n => {
    if (n.kind === 'document') {
      return canViewCode(n.code) ? [n] : [];
    }
    if (n.kind === 'menu') {
      const codes = n.codes.filter(canViewCode);
      return codes.length ? [{ ...n, codes }] : [];
    }
    return can(n.permission) ? [n] : [];
  });

/** Toàn bộ mã chứng từ trong các nút (để đếm số chứng từ) */
export const flowCodes = (nodes: FlowNode[]) =>
  nodes.flatMap(n =>
    n.kind === 'document' ? [n.code] : n.kind === 'menu' ? n.codes : [],
  );
