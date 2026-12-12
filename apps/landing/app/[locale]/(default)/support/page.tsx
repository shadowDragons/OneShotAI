'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'

export default function SupportPage() {
  const t = useTranslations('support')
  const footerT = useTranslations('saas_one.footer')

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async e => {
    e.preventDefault()
    setSubmitting(true)

    // In a real implementation, you would send this data to your server
    // For now, we'll just simulate a successful submission
    setTimeout(() => {
      toast.success(t('form.success.title'), {
        description: t('form.success.description'),
      })
      setName('')
      setEmail('')
      setMessage('')
      setSubmitting(false)
    }, 1000)
  }

  const emailAddress = 'shadowdragon4399@gmail.com'

  return (
    <div className='container mx-auto px-4 py-16 max-w-5xl'>
      <h1 className='text-4xl font-bold text-center mb-6'>{t('title')}</h1>
      <p className='text-center text-zinc-600 dark:text-zinc-400 mb-12 max-w-2xl mx-auto'>{t('description')}</p>

      <div className='grid grid-cols-1 md:grid-cols-2 gap-12 mb-16'>
        <div className='bg-white dark:bg-zinc-900 rounded-lg shadow-sm border p-6'>
          <h2 className='text-2xl font-bold mb-4'>{t('contactOptions.title')}</h2>
          <p className='mb-6 text-zinc-600 dark:text-zinc-400'>{t('contactOptions.description')}</p>

          <div className='space-y-4'>
            <div className='flex items-start gap-3'>
              <div className='rounded-full bg-primary/10 p-2 mt-1'>
                <svg
                  xmlns='http://www.w3.org/2000/svg'
                  fill='none'
                  viewBox='0 0 24 24'
                  strokeWidth={1.5}
                  stroke='currentColor'
                  className='w-5 h-5 text-primary'
                >
                  <path
                    strokeLinecap='round'
                    strokeLinejoin='round'
                    d='M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75'
                  />
                </svg>
              </div>
              <div>
                <h3 className='font-medium'>{t('contactOptions.email.title')}</h3>
                <p className='text-sm text-zinc-600 dark:text-zinc-400 mb-2'>{t('contactOptions.email.description')}</p>
                <Link href={`mailto:${emailAddress}`} className='text-sm text-primary hover:underline'>
                  {emailAddress}
                </Link>
              </div>
            </div>

            <div className='flex items-start gap-3'>
              <div className='rounded-full bg-primary/10 p-2 mt-1'>
                <svg
                  xmlns='http://www.w3.org/2000/svg'
                  fill='none'
                  viewBox='0 0 24 24'
                  strokeWidth={1.5}
                  stroke='currentColor'
                  className='w-5 h-5 text-primary'
                >
                  <path
                    strokeLinecap='round'
                    strokeLinejoin='round'
                    d='M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 5.25h.008v.008H12v-.008Z'
                  />
                </svg>
              </div>
              <div>
                <h3 className='font-medium'>{t('contactOptions.faq.title')}</h3>
                <p className='text-sm text-zinc-600 dark:text-zinc-400 mb-2'>{t('contactOptions.faq.description')}</p>
                <Link href='/#faq' className='text-sm text-primary hover:underline'>
                  {t('contactOptions.faq.view')}
                </Link>
              </div>
            </div>
          </div>
        </div>

        <div className='bg-white dark:bg-zinc-900 rounded-lg shadow-sm border p-6'>
          <h2 className='text-2xl font-bold mb-4'>{t('form.title')}</h2>
          <p className='mb-6 text-zinc-600 dark:text-zinc-400'>{t('form.description')}</p>

          <form onSubmit={handleSubmit} className='space-y-4'>
            <div>
              <label htmlFor='name' className='block text-sm font-medium mb-1'>
                {t('form.name.label')}
              </label>
              <Input id='name' value={name} onChange={e => setName(e.target.value)} placeholder={t('form.name.placeholder')} required />
            </div>

            <div>
              <label htmlFor='email' className='block text-sm font-medium mb-1'>
                {t('form.email.label')}
              </label>
              <Input id='email' type='email' value={email} onChange={e => setEmail(e.target.value)} placeholder={t('form.email.placeholder')} required />
            </div>

            <div>
              <label htmlFor='message' className='block text-sm font-medium mb-1'>
                {t('form.message.label')}
              </label>
              <Textarea id='message' value={message} onChange={e => setMessage(e.target.value)} placeholder={t('form.message.placeholder')} rows={5} required />
            </div>

            <Button type='submit' className='w-full' disabled={submitting}>
              {submitting ? t('form.submitting') : t('form.submit')}
            </Button>
          </form>
        </div>
      </div>

      <div className='bg-white dark:bg-zinc-900 rounded-lg shadow-sm border p-6'>
        <h2 className='text-2xl font-bold mb-4'>{t('response.title')}</h2>
        <p className='mb-4 text-zinc-600 dark:text-zinc-400'>{t('response.description')}</p>

        <div className='flex items-center justify-center gap-3 text-sm text-zinc-600 dark:text-zinc-400 mt-8'>
          <div className='flex items-center gap-1'>
            <div className='w-3 h-3 rounded-full bg-green-500'></div>
            <span>{t('response.times.business')}</span>
          </div>
          <div className='flex items-center gap-1'>
            <div className='w-3 h-3 rounded-full bg-yellow-500'></div>
            <span>{t('response.times.weekends')}</span>
          </div>
          <div className='flex items-center gap-1'>
            <div className='w-3 h-3 rounded-full bg-red-500'></div>
            <span>{t('response.times.holidays')}</span>
          </div>
        </div>
      </div>
    </div>
  )
}
