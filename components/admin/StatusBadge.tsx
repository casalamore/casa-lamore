import type { InquiryStatus } from "@/lib/inquiries";

export const STATUS_LABEL: Record<InquiryStatus, string> = {
  new: "Nueva",
  awaiting_payment: "Esperando pago",
  paid: "Pagada",
  shipped: "Enviada",
  cancelled: "Cancelada",
};

// Azul, nueva; naranja, por hacer; verde, enviada; gris, cancelada.
const TONE: Record<InquiryStatus, string> = {
  new: "bg-[#e0edff] text-[#1d4ed8]",
  awaiting_payment: "bg-[#fff1e0] text-[#b45309] ring-1 ring-inset ring-[#f5c38a]",
  paid: "bg-[#fff1e0] text-[#b45309]",
  shipped: "bg-[#d7f7c2] text-[#05690d]",
  cancelled: "bg-[#efefef] text-[#525252]",
};

export function StatusBadge({ status }: { status: InquiryStatus }) {
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded px-1.5 py-px text-[12px] font-medium leading-[18px] ${TONE[status]}`}>
      {STATUS_LABEL[status]}
    </span>
  );
}
