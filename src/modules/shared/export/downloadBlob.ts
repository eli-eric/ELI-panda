/** Saves a blob to the user's disk under the given file name. */
export const downloadBlob = (blob: Blob, fileName: string) => {
    const url = window.URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = fileName
    anchor.click()
    // Revoke after the click is handled; immediate revoke breaks downloads in some browsers
    setTimeout(() => window.URL.revokeObjectURL(url), 0)
}
