/** Bilhete de exemplo do topo da página: sai da "impressora" uma única vez. */
const EXAMPLE_LINES = [
  { label: "A", main: "07 19 33 48 61", bonus: "14" },
  { label: "B", main: "02 11 27 39 56", bonus: "08" },
  { label: "C", main: "05 23 31 44 67", bonus: "21" },
];

export function HeroTicket() {
  return (
    <figure className="mx-auto w-full max-w-[360px]">
      <div aria-hidden="true" className="relative z-10 mx-auto h-4 w-[92%] rounded-b-md bg-ink shadow-[0_6px_0_-3px_#0003]" />
      <div className="ticket-print -mt-1 drop-shadow-[0_14px_18px_rgba(20,32,43,0.14)]">
        <div className="thermal relative overflow-hidden px-6 pt-7 pb-9 font-mono text-[13px] leading-6 text-ink">
          <p className="text-lg font-semibold tracking-wide">MEGA DEMO</p>
          <p>SORTEIO SÁB 22:59 NOVA YORK</p>
          <p>PONTO DE VENDA SIMULADO Nº 042</p>
          <p className="my-3 border-t border-dashed border-ink/60" />
          {EXAMPLE_LINES.map((line) => (
            <p key={line.label} className="font-semibold">
              {line.label}&nbsp;&nbsp;{line.main}&nbsp;&nbsp;|&nbsp;{line.bonus}
            </p>
          ))}
          <div className="barcode mt-4 h-12 w-full" />
          <p className="mt-2">SÉRIE 4410-2093-7715</p>
          <p
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex -rotate-[24deg] items-center justify-center font-sans text-[2.1rem] font-extrabold tracking-wider text-red/25"
          >
            SIMULAÇÃO
          </p>
        </div>
      </div>
      <figcaption className="mt-4 text-sm text-ink-soft">
        É isto que você recebe antes do sorteio: a imagem do bilhete comprado para você. Aqui, um
        exemplo fictício.
      </figcaption>
    </figure>
  );
}
