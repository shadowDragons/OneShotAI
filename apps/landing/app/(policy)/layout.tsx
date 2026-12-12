import { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Policy',
  description: 'Policy pages',
}

export default function PolicyLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang='zh'>
      <body>
        <main className='min-h-screen bg-[#fffbf7]'>
          <div className='mx-auto max-w-4xl px-6'>{children}</div>
        </main>
      </body>
    </html>
  )
}
