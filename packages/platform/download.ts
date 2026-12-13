// The browser and the desktop client both honor user-initiated blob downloads without filesystem access.
export function download(data: Blob, filename: string) {
  const url = URL.createObjectURL(data)
  try {
    const link = document.createElement('a')
    link.download = filename
    link.href = url
    link.click()
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(url), 30_000)
  }
}
