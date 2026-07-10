import { prisma } from "@/lib/prisma";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { recordTimelineEvent } from "./timeline";
import type { AttachmentType } from "@/generated/prisma/client";

function mimeToType(mime: string): AttachmentType {
  if (mime.includes("pdf")) return "PDF";
  if (mime.includes("word") || mime.includes("docx")) return "DOCX";
  if (mime.startsWith("image/")) return "IMAGE";
  if (mime.includes("csv")) return "CSV";
  if (mime.includes("zip")) return "ZIP";
  return "OTHER";
}

export async function getAttachments(opportunityId: string) {
  return prisma.opportunityAttachment.findMany({
    where: { opportunityId },
    orderBy: { createdAt: "desc" },
  });
}

export async function addLinkAttachment(opportunityId: string, linkUrl: string, filename: string) {
  const attachment = await prisma.opportunityAttachment.create({
    data: {
      opportunityId,
      filename,
      linkUrl,
      type: "LINK",
      mimeType: "text/uri-list",
    },
  });
  await recordTimelineEvent(opportunityId, "DOCUMENT_ADDED", `Link added: ${filename}`, {
    attachmentId: attachment.id,
  });
  return attachment;
}

export async function saveFileAttachment(
  opportunityId: string,
  file: { name: string; type: string; size: number; buffer: Buffer }
) {
  const uploadDir = path.join(process.cwd(), "public", "uploads", opportunityId);
  await mkdir(uploadDir, { recursive: true });
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const storagePath = `/uploads/${opportunityId}/${safeName}`;
  await writeFile(path.join(process.cwd(), "public", storagePath), file.buffer);

  const attachment = await prisma.opportunityAttachment.create({
    data: {
      opportunityId,
      filename: file.name,
      mimeType: file.type,
      size: file.size,
      storagePath,
      type: mimeToType(file.type),
    },
  });
  await recordTimelineEvent(opportunityId, "DOCUMENT_ADDED", `File uploaded: ${file.name}`, {
    attachmentId: attachment.id,
  });
  return attachment;
}

export async function deleteAttachment(id: string, opportunityId: string) {
  const att = await prisma.opportunityAttachment.delete({ where: { id } });
  await recordTimelineEvent(opportunityId, "DOCUMENT_ADDED", `Attachment removed: ${att.filename}`);
  return att;
}

export async function getRequiredDocuments(opportunityId: string) {
  return prisma.requiredDocument.findMany({
    where: { opportunityId },
    orderBy: { createdAt: "asc" },
  });
}

export async function seedRequiredDocuments(opportunityId: string, names: string[]) {
  const existing = await prisma.requiredDocument.count({ where: { opportunityId } });
  if (existing > 0) return;
  if (!names.length) return;
  await prisma.requiredDocument.createMany({
    data: names.map((name) => ({ opportunityId, name })),
  });
}

export async function toggleRequiredDocument(id: string) {
  const doc = await prisma.requiredDocument.findUnique({ where: { id } });
  if (!doc) return null;
  return prisma.requiredDocument.update({
    where: { id },
    data: { isCollected: !doc.isCollected },
  });
}
