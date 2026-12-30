import type { OrderStatus } from "@/lib/orders";

export const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "Sin pagar",
  paid: "Por enviar",
  shipped: "Enviado",
  cancelled: "Cancelado",
  refunded: "Reembolsado",
};

// Naranja, por hacer; verde, enviado; gris, cancelado o reembolsado.
const TONE: Record<OrderStatus, string> = {
  pending: "bg-[#efefef] text-[#525252]",
  paid: "bg-[#fff1e0] text-[#b45309]",
  shipped: "bg-[#d7f7c2] text-[#05690d]",
  cancelled: "bg-[#efefef] text-[#525252]",
  refunded: "bg-[#efefef] text-[#525252]",
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded px-1.5 py-px text-[12px] font-medium leading-[18px] ${TONE[status]}`}>
      {STATUS_LABEL[status]}
    </span>
  );
}
