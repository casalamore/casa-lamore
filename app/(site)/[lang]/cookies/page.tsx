import type { Metadata } from "next";
import { getSettings } from "@/lib/content";
import { dict, toLang, type Lang } from "@/lib/i18n";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]/cookies">): Promise<Metadata> {
  const lang = toLang((await params).lang);
  const t = dict(lang).meta;
  return pageMetadata({ title: t.cookies, description: t.cookiesDescription, path: "/cookies", lang });
}

/**
 * Política de cookies (texto fijo, en inglés y en español). La web no pone cookies a los visitantes:
 * el carrito va en el localStorage del navegador; la del pago a medias es técnica; las del panel
 * (/admin) y de la vista previa del Studio, técnicas y solo para Aina. Sin analítica ni publicidad, así
 * que no hace falta aviso. Si algún día se añade analítica, hay que cambiar este texto (los dos
 * idiomas) y pedir consentimiento antes.
 */
const TEXT: Record<Lang, { title: string; updated: string; sections: { title: string; body: string }[]; changes: string; contact: string }> = {
  en: {
    title: "Cookie policy",
    updated: "Last updated: December 2026",
    sections: [
      {
        title: "No tracking cookies",
        body: "Casa Lamore (casalamoreee.com) does not use cookies to track you, analyse your visit or show you advertising. That is why you will not see a cookie banner on this website.",
      },
      {
        title: "What we store in your browser",
        body: "Your cart. The products you add are saved in your browser’s local storage, so they are still there if you close the page and come back. This information stays on your device until you pay, and you can remove it at any time by emptying your cart or clearing your browser’s data.",
      },
      {
        title: "Strictly necessary cookies",
        body: "When you click “Checkout”, a technical cookie remembers that payment for 35 minutes, so that it can be closed if you start another one. Other technical cookies are only used in private areas that visitors do not access: the order panel, to keep Casa Lamore signed in, and the preview used to edit the website’s content.",
      },
      {
        title: "Third parties",
        body: "The website is hosted on Vercel and product photos are served by Sanity (cdn.sanity.io). Neither of them sets cookies on this website. Payments are made on Stripe’s secure checkout page (checkout.stripe.com), which has its own cookie policy. The fonts are served from this website itself, so no requests are made to Google or other font services.",
      },
      {
        title: "Your orders and bookings",
        body: "The details you enter when you pay or book a workshop (name, email, address and phone) are only used to process your order or booking, send it and contact you about it.",
      },
    ],
    changes: "If we ever add analytics or any other non-essential cookies, we will update this page and ask for your consent first.",
    contact: "For any question, write to",
  },
  es: {
    title: "Política de cookies",
    updated: "Última actualización: diciembre de 2026",
    sections: [
      {
        title: "Sin cookies de seguimiento",
        body: "Casa Lamore (casalamoreee.com) no usa cookies para seguirte, analizar tu visita ni mostrarte publicidad. Por eso no verás ningún aviso de cookies en esta web.",
      },
      {
        title: "Qué guardamos en tu navegador",
        body: "Tu carrito. Los productos que añades se guardan en el almacenamiento local de tu navegador, para que sigan ahí si cierras la página y vuelves. Esta información se queda en tu dispositivo hasta que pagas, y puedes borrarla cuando quieras vaciando el carrito o borrando los datos del navegador.",
      },
      {
        title: "Cookies estrictamente necesarias",
        body: "Al pulsar «Finalizar compra», una cookie técnica recuerda ese pago durante 35 minutos, para poder cerrarlo si empiezas otro. Las demás cookies técnicas solo se usan en zonas privadas a las que no acceden los visitantes: el panel de pedidos, para mantener la sesión de Casa Lamore, y la vista previa con la que se edita el contenido de la web.",
      },
      {
        title: "Terceros",
        body: "La web está alojada en Vercel y las fotos de los productos las sirve Sanity (cdn.sanity.io). Ninguno de los dos pone cookies en esta web. Los pagos se hacen en la página de pago segura de Stripe (checkout.stripe.com), que tiene su propia política de cookies. Las fuentes se sirven desde esta misma web, así que no se hace ninguna petición a Google ni a otros servicios de fuentes.",
      },
      {
        title: "Tus pedidos y reservas",
        body: "Los datos que escribes al pagar o al reservar un taller (nombre, email, dirección y teléfono) solo se usan para tramitar tu pedido o tu reserva, enviarlo y ponernos en contacto contigo sobre ello.",
      },
    ],
    changes: "Si algún día añadimos analítica u otras cookies que no sean necesarias, actualizaremos esta página y te pediremos permiso antes.",
    contact: "Para cualquier pregunta, escribe a",
  },
};

export default async function CookiesPage({ params }: PageProps<"/[lang]/cookies">) {
  const lang = toLang((await params).lang);
  const t = TEXT[lang];
  const { email } = await getSettings(lang);
  return (
    <article className="px-[var(--margin)] pb-[100px] pt-[var(--page-top-wide)] lg:pb-[160px]">
      <div className="mx-auto grid w-full max-w-[560px] gap-[40px] font-sans text-caption">
        <header>
          <h1 className="font-serif text-body uppercase">{t.title}</h1>
          <p className="mt-[8px] text-muted">{t.updated}</p>
        </header>

        {t.sections.map((s) => (
          <Section key={s.title} title={s.title}>
            <p>{s.body}</p>
          </Section>
        ))}

        <Section title={lang === "es" ? "Cambios y contacto" : "Changes and contact"}>
          <p>
            {t.changes}
            {email && (
              <>
                {" "}
                {t.contact}{" "}
                <a href={`mailto:${email}`} className="underline decoration-[0.5px] underline-offset-[3px]">
                  {email}
                </a>
                .
              </>
            )}
          </p>
        </Section>
      </div>
    </article>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-[12px]">
      <h2 className="text-muted">{title}</h2>
      {children}
    </section>
  );
}
