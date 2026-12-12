// Next.js page props
export type PageProps = {
  params: {
    locale: string
    [key: string]: string
  }
  searchParams?: { [key: string]: string | string[] | undefined }
}
