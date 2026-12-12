import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Item, Section } from '@/types/landing'
import { useTranslations } from 'next-intl'
import Link from 'next/link'

export default function Faq() {
  const t = useTranslations('saas_one.faq')
  const footerT = useTranslations('saas_one.footer')
  const items = t.raw('items')

  // 处理items为undefined或空数组的情况
  if (!items || !Array.isArray(items) || items.length === 0) {
    return null
  }

  const emailAddress = 'shadowdragon4399@gmail.com'

  return (
    <section className='bg-gradient-to-t from-zinc-50 to-white dark:from-zinc-950' id='faq'>
      <div className='mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-24 lg:px-8'>
        <div className='mx-auto max-w-4xl'>
          <h2 className='text-3xl font-bold tracking-tight text-primary sm:text-4xl text-center'>{t('title')}</h2>
          <div className='mt-4 text-center text-sm font-semibold tracking-wide'>{t('description')}</div>
          <Accordion type='single' collapsible className='space-y-4 mt-8'>
            {items.map((item: Item, idx: number) => (
              <AccordionItem key={idx} value={`item-${idx}`} className='rounded-lg shadow-sm border'>
                <AccordionTrigger className='px-4 py-4'>
                  <span className='text-left font-medium'>{item.title}</span>
                </AccordionTrigger>
                <AccordionContent className='px-4 pb-4 pt-2 text-gray-600'>{item.description}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>

          {/* Support Section */}
          <div className='mt-12 bg-white dark:bg-zinc-900 rounded-lg shadow-sm border p-6'>
            <h3 className='text-2xl font-bold tracking-tight text-primary mb-4 text-center'>Need Help?</h3>
            <p className='text-center mb-6'>We're here to help! If you have any questions or need assistance, please contact us.</p>

            <div className='flex justify-center'>
              <Link
                href={`mailto:${emailAddress}`}
                className='flex items-center justify-center gap-2 px-4 py-2 rounded-md bg-primary/10 text-primary hover:bg-primary/20 transition-colors'
              >
                <svg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' strokeWidth={1.5} stroke='currentColor' className='w-5 h-5'>
                  <path
                    strokeLinecap='round'
                    strokeLinejoin='round'
                    d='M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75'
                  />
                </svg>
                Email Support
              </Link>
            </div>

            <div className='mt-6 text-center text-sm text-gray-500'>We typically respond to all inquiries within 24 hours.</div>
          </div>
        </div>
      </div>
    </section>
  )
}
