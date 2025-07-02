export async function parseFormData(request: Request): Promise<{
    fields: Record<string, string>
    files: Record<string, File>
  }> {
    const formData = await request.formData()
  
    const fields: Record<string, string> = {}
    const files: Record<string, File> = {}
  
    formData.forEach((value, key) => {
      if (typeof value === "string") {
        fields[key] = value
      } else {
        files[key] = value as File
      }
    })
  
    return { fields, files }
  }
  