import { Metadata } from 'next'
import GitHubStarredList from '@/components/github-starred-list'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'

type PageProps = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'Manage' })

  return {
    title: t('title'),
    description: t('description'),
  }
}

export default async function ManagePage({ params }: PageProps) {
  const { locale } = await params
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) redirect(`/${locale}`)
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  // 如果用户未登录，重定向到首页
  if (!user) {
    redirect(`/${locale}`)
  }

  const t = await getTranslations({ locale, namespace: 'Manage' })

  return (
    <div className='container mx-auto px-4 py-8'>
      <h1 className='text-3xl font-bold mb-2'>{t('githubStars')}</h1>
      <p className='text-gray-600 mb-8'>{t('starredReposDescription')}</p>

      <GitHubStarredList />
    </div>
  )
}
