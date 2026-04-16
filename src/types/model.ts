export interface Model {
  id: string
  name: string
  description: string
  main_file_path: string
  thumbnail_path?: string
  thumbnailUrl?: string

  created_at: string
  updated_at: string

  is_public: boolean
  area?: string

  files: ModelFile[]   // ✅ совпадает с Prisma

  variants?: {
    construction?: string
    design?: string
  }
}
  
  export interface ModelFormData {
    name: string
    description: string
    isPublic: boolean
    file?: File
    constructionFile?: File
    designFile?: File
    thumbnail?: File
    files?: {
      create: {
        title: string
        url: string
      }[]
    }
  }
  export interface ModelFile{
    title:string,
    url:string
  }
  
  