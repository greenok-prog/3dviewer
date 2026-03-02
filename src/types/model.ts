export interface Model {
    id: string
    name: string
    description: string
    url: string
    thumbnailUrl: string
    createdAt: string
    updatedAt: string
    userId?: string
    isPublic: boolean,
    area?:string,
    version: number,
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
  }
  
  