import { prisma } from "@/lib/prisma"

export async function getAllModels(name?: string) {
  return prisma.model.findMany({
    where:{ name: name ? { contains: name, mode: "insensitive" } : undefined },
    orderBy: { created_at: "desc" },
  })
}

export async function getModelById(id: string) {
  return prisma.model.findUnique({ where: { id } })
}

export async function createModel(data: {
  id: string
  name: string
  description?: string
  main_file_path: string
  thumbnail_path?: string
  construction_file_path?: string
  design_file_path?: string
  is_public: boolean,
  files?: {
    create: {
      title: string
      file_path: string
    }[]
  }
}) {
  return prisma.model.create({ data })
}

export async function updateModel(
  id: string,
  updates: Partial<{
    name: string
    description: string
    main_file_path: string
    thumbnail_path: string
    construction_file_path: string
    design_file_path: string
    is_public: boolean
  }>
) {
  return prisma.model.update({
    where: { id },
    data: updates,
  })
}

export async function deleteModel(id: string) {
  return prisma.model.delete({ where: { id } })
}
