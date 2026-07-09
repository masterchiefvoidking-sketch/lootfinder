import { prisma } from "@/lib/prisma";
import { recordTimelineEvent } from "./timeline";

export async function getNotes(opportunityId: string) {
  return prisma.opportunityNote.findMany({
    where: { opportunityId },
    orderBy: [{ isPinned: "desc" }, { updatedAt: "desc" }],
  });
}

export async function createNote(
  opportunityId: string,
  content: string,
  opts?: { isPinned?: boolean; isPrivate?: boolean }
) {
  const note = await prisma.opportunityNote.create({
    data: {
      opportunityId,
      content,
      isPinned: opts?.isPinned ?? false,
      isPrivate: opts?.isPrivate ?? false,
    },
  });
  await recordTimelineEvent(opportunityId, "NOTE_ADDED", "Note added");
  return note;
}

export async function updateNote(
  id: string,
  data: { content?: string; isPinned?: boolean; isPrivate?: boolean }
) {
  return prisma.opportunityNote.update({ where: { id }, data });
}

export async function deleteNote(id: string, opportunityId: string) {
  await prisma.opportunityNote.delete({ where: { id } });
  await recordTimelineEvent(opportunityId, "NOTE_ADDED", "Note deleted");
}

export async function getTags(opportunityId: string) {
  return prisma.opportunityTag.findMany({ where: { opportunityId } });
}

export async function addTag(opportunityId: string, name: string) {
  const normalized = name.trim().toLowerCase();
  if (!normalized) return null;
  try {
    const tag = await prisma.opportunityTag.create({
      data: { opportunityId, name: normalized },
    });
    await recordTimelineEvent(opportunityId, "TAG_ADDED", `Tag added: ${normalized}`);
    return tag;
  } catch {
    return null;
  }
}

export async function removeTag(id: string) {
  return prisma.opportunityTag.delete({ where: { id } });
}

export async function setTags(opportunityId: string, names: string[]) {
  await prisma.opportunityTag.deleteMany({ where: { opportunityId } });
  const unique = [...new Set(names.map((n) => n.trim().toLowerCase()).filter(Boolean))];
  if (unique.length) {
    await prisma.opportunityTag.createMany({
      data: unique.map((name) => ({ opportunityId, name })),
    });
  }
}
