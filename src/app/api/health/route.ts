/** Verificação de saúde usada pelo monitoramento. */
export function GET() {
  return Response.json({ status: "ok", mode: "demonstração", realOperations: false });
}
