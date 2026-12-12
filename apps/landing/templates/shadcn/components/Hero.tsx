import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { useTranslations } from 'next-intl'

export default function Hero() {
  const t = useTranslations('saas_one.hero')
  const buttons = t.raw('buttons')
  const hasImage = t.raw('image')

  // 确保buttons是数组
  const validButtons = Array.isArray(buttons) ? buttons : []

  return (
    <div className='bg-gradient-to-t from-zinc-50 to-white dark:from-zinc-950 dark:to-black relative'>
      <div className="absolute bg-[url('/_convertfast/gradient-bg-0.svg')] bg-auto bg-no-repeat z-0 inset-0 top-0 bottom-0 left-0 right-0 grayscale"></div>
      <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8 relative z-10'>
        <div className='max-w-4xl mx-auto text-center'>
          <h2 className='text-5xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-primary mb-3 drop-shadow-md'>{t('title')}</h2>
          <p className='text-xl sm:text-2xl text-muted-foreground mb-8'>{t('description')}</p>

          {/* App Store 下载按钮 */}
          <div className='flex justify-center mb-8'>
            <Button asChild size='lg' className='bg-black hover:bg-gray-800 text-white font-semibold px-8 py-4 text-lg shadow-lg'>
              <Link
                href='https://apps.apple.com/us/app/ai%E4%B8%80%E6%8B%8D%E9%80%9A/id6743514595'
                target='_blank'
                rel='noopener noreferrer'
                className='flex items-center gap-3'
              >
                <svg className='w-6 h-6' viewBox='0 0 24 24' fill='currentColor'>
                  <path d='M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z' />
                </svg>
                {t('downloadButton')}
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
