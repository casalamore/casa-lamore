import type { Metadata } from "next";
import { getSettings } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Cookies",
  description: "Casa Lamore does not use cookies to track visitors. What this website stores in your browser and why.",
  path: "/cookies",
});

/**
 * Política de cookies (texto fijo, en inglés como la web). La web no pone cookies a los visitantes:
 * el carrito va en el localStorage del navegador; las cookies del panel (/admin) y de la vista previa
 * del Studio son técnicas y solo para Aina. Sin analítica ni publicidad, así que no hace falta aviso.
 * Si algún día se añade analítica, hay que cambiar este texto y pedir consentimiento antes.
 */
export default async function CookiesPage() {
  const { email } = await getSettings();
  return (
    <article className="px-[var(--margin)] pb-[100px] pt-[var(--page-top-wide)] lg:pb-[160px]">
      <div className="mx-auto grid w-full max-w-[560px] gap-[40px] font-sans text-caption">
        <header>
          <h1 className="font-serif text-body uppercase">Cookie policy</h1>
          <p className="mt-[8px] text-muted">Last updated: December 2026</p>
        </header>

        <Section title="No tracking cookies">
          <p>
            Casa Lamore (casalamoreee.com) does not use cookies to track you, analyse your visit or show you advertising. That is why
            you will not see a cookie banner on this website.
          </p>
        </Section>

        <Section title="What we store in your browser">
          <p>
            Your bag. The products you add are saved in your browser&rsquo;s local storage, so they are still there if you close the
            page and come back. This information stays on your device until you send an inquiry, and you can remove it at any time
            by emptying your bag or clearing your browser&rsquo;s data.
          </p>
        </Section>

        <Section title="Strictly necessary cookies">
          <p>
            When you click &ldquo;Checkout&rdquo;, a technical cookie remembers that payment for 35 minutes, so that it can be
            closed if you start another one. Other technical cookies are only used in private areas that visitors do not access:
            the order panel, to keep Casa Lamore signed in, and the preview used to edit the website&rsquo;s content.
          </p>
        </Section>

        <Section title="Third parties">
          <p>
            The website is hosted on Vercel and product photos are served by Sanity (cdn.sanity.io). Neither of them sets cookies
            on this website. Payments are made on Stripe&rsquo;s secure checkout page (checkout.stripe.com), which has its own
            cookie policy. The fonts are served from this website itself, so no requests are made to Google or other font
            services.
          </p>
        </Section>

        <Section title="Your orders and bookings">
          <p>
            The details you enter when you pay or book a workshop (name, email, address and phone) are only used to process your
            order or booking, send it and contact you about it.
          </p>
        </Section>

        <Section title="Changes and contact">
          <p>
            If we ever add analytics or any other non-essential cookies, we will update this page and ask for your consent first.
            {email && (
              <>
                {" "}
                For any question, write to{" "}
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
