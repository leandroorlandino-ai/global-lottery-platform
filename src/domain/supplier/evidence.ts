import { sameLine, sortedLine, type Line } from "../games";

export interface EvidenceCheck {
  ok: boolean;
  problems: string[];
}

/** Confere se os jogos impressos na evidência são exatamente os jogos do pedido. */
export function compareEvidence(ordered: Line[], printed: Line[]): EvidenceCheck {
  const problems: string[] = [];
  if (ordered.length !== printed.length) {
    problems.push(`Quantidade de jogos diferente: pedido ${ordered.length}, bilhete ${printed.length}.`);
  }
  ordered.forEach((line, index) => {
    const other = printed[index];
    if (other && !sameLine(line, other)) {
      const fmt = (l: Line) => {
        const s = sortedLine(l);
        return s.bonus.length ? `${s.main.join(" ")} + ${s.bonus.join(" ")}` : s.main.join(" ");
      };
      problems.push(`Jogo ${String.fromCharCode(65 + index)}: pedido ${fmt(line)}, impresso ${fmt(other)}.`);
    }
  });
  return { ok: problems.length === 0, problems };
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

const pad = (n: number) => String(n).padStart(2, "0");

export interface SimulatedTicketImage {
  lotteryName: string;
  drawLabel: string;
  lines: Line[];
  serial: string;
  terminalAt: string;
  retailer: string;
}

/**
 * Desenha a "imagem do bilhete" do SIMULADOR. A marca d'água não é opcional:
 * não existe parâmetro para removê-la (regra: nunca apresentar imagem fictícia
 * como bilhete real). Em produção, as imagens virão da LTech, não daqui.
 */
export function renderSimulatedTicketSvg(input: SimulatedTicketImage): string {
  const width = 340;
  const lineHeight = 26;
  const top = 150;
  const height = top + input.lines.length * lineHeight + 150;
  const rows = input.lines
    .map((raw, index) => {
      const line = sortedLine(raw);
      const main = line.main.map(pad).join("  ");
      const bonus = line.bonus.length ? `  |  ${line.bonus.map(pad).join(" ")}` : "";
      const y = top + index * lineHeight;
      return `<text x="24" y="${y}" font-size="15" font-weight="600">${String.fromCharCode(65 + index)}   ${main}${bonus}</text>`;
    })
    .join("");
  const barsY = top + input.lines.length * lineHeight + 18;
  const digits = input.serial.replace(/\D/g, "");
  const bars = Array.from(digits + digits)
    .map((d, i) => {
      const w = 1 + (Number(d) % 3);
      return `<rect x="${24 + i * 12}" y="${barsY}" width="${w}" height="44" fill="#1a2430"/>`;
    })
    .join("");
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Imagem simulada de bilhete, sem valor">`,
    `<rect width="${width}" height="${height}" fill="#ffffff"/>`,
    `<rect x="8" y="8" width="${width - 16}" height="${height - 16}" fill="none" stroke="#c9d3dc" stroke-dasharray="3 4"/>`,
    `<g font-family="'IBM Plex Mono', ui-monospace, monospace" fill="#1a2430">`,
    `<text x="24" y="44" font-size="20" font-weight="600">${escapeXml(input.lotteryName.toUpperCase())}</text>`,
    `<text x="24" y="70" font-size="12">SORTEIO ${escapeXml(input.drawLabel)}</text>`,
    `<text x="24" y="90" font-size="12">${escapeXml(input.retailer)}</text>`,
    `<text x="24" y="110" font-size="12">TERMINAL ${escapeXml(input.terminalAt.slice(0, 16).replace("T", " "))} UTC</text>`,
    `<line x1="24" y1="124" x2="${width - 24}" y2="124" stroke="#1a2430" stroke-dasharray="2 3"/>`,
    rows,
    bars,
    `<text x="24" y="${barsY + 68}" font-size="12">SÉRIE ${escapeXml(input.serial)}</text>`,
    `<text x="24" y="${barsY + 88}" font-size="11">IMAGEM GERADA PELO SIMULADOR. SEM VALOR.</text>`,
    `</g>`,
    `<g transform="rotate(-28 ${width / 2} ${height / 2})" font-family="Arial, sans-serif" font-weight="700" fill="#c0262d" fill-opacity="0.3" text-anchor="middle">`,
    `<text x="${width / 2}" y="${height / 2 - 30}" font-size="30">SIMULAÇÃO</text>`,
    `<text x="${width / 2}" y="${height / 2 + 10}" font-size="22">NÃO É BILHETE</text>`,
    `</g>`,
    `</svg>`,
  ].join("");
}
