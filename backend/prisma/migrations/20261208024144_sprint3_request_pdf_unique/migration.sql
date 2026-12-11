-- Una solicitud admite un solo PDF de la solicitud (HU-13, D-59).
-- El caso de uso lo chequea antes, pero dos subidas simultáneas pueden pasar las dos:
-- la base es la que garantiza que gane una sola.
-- Índice parcial: Prisma no lo expresa en schema.prisma.
-- Cuenta también las subidas sin confirmar, porque ya ocupan el lugar.
CREATE UNIQUE INDEX "file_request_pdf_key"
  ON "file" ("entity_type", "entity_id")
  WHERE "document_type" = 'REQUEST_PDF' AND "is_active";
