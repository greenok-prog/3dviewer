import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  const count = await prisma.model.count()
  if (count === 0) {
    await prisma.model.create({
      data: {
        id: 'demo',
        name: 'Demo Model',
        description: 'This is a demo model',
        main_file_path: '/viewer/uploads/demo.glb',
        design_file_path: '/viewer/uploads/demo.glb',
        construction_file_path: null,
        thumbnail_path: null,
        is_public: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
    })
    console.log('🌱 Seed завершён')
  }
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
