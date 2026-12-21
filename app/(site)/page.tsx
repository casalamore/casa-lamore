import { BackgroundVideo } from "@/components/BackgroundVideo";

/** Home: vídeo a pantalla completa con la fecha de lanzamiento. Todo fijo aquí mientras se maqueta. */
export default function HomePage() {
  return (
    <section data-header="light" className="relative h-svh min-h-[420px] overflow-hidden bg-[#93897b] text-center text-white">
      <BackgroundVideo src="/temp/home-video.mov" className="absolute inset-0 size-full object-cover" />
      {/* Velo negro del diseño, para que se lean los textos. */}
      <div className="absolute inset-0 bg-black/20" />
      <h1 className="sr-only">Casa Lamore</h1>
      <p className="absolute inset-x-0 top-1/2 -translate-y-1/2 text-[30px] italic leading-[1.05]">
        Estimated release date
        <br />X DECEMBER , 2026
      </p>
      <p className="absolute inset-x-0 bottom-[48px] text-[16px] tracking-[0.2em]">
        The Beauty Of Simplicity In Your
        <br />
        Everyday Rituals .
      </p>
    </section>
  );
}
