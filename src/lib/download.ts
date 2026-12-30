// The one-file preview build runs in a frame that blocks downloads, so the buttons are left out there.
export const CAN_DOWNLOAD = import.meta.env.MODE !== "preview"

export function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }))
  const link = document.createElement("a")
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
