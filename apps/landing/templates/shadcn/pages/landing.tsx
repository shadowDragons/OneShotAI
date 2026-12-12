'use client'

import { Suspense } from 'react'
import { motion } from 'framer-motion'
import Cta from '../components/Cta'
import Faq from '../components/Faq'
import Feature from '../components/Feature'
import Hero from '../components/Hero'
import Section from '../components/Section'
import Testimonial from '../components/Testimonial'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { useTranslations } from 'next-intl'
import { useEffect, useState } from 'react'
import AuthenticatedGitHubStarManager from '@/templates/shadcn/components/AuthenticatedGitHubStarManager'

const NameGenerator = dynamic(() => import('../components/NameGenerator'), {
  loading: () => <div>Loading...</div>,
})

const PricingOnetime = dynamic(() => import('../../../components/PricingOnetime'), {
  loading: () => <div>Loading...</div>,
})

const GitHubStarManager = dynamic(() => import('../../../components/github-starred-list'), {
  loading: () => <div>Loading...</div>,
})

const scrollVariants = {
  hidden: { y: 50, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: {
      duration: 0.7,
      ease: 'easeInOut',
    },
  },
}

export default function ShadcnLandingPage({ locale }) {
  const t = useTranslations('Manage')
  const [isFaded, setIsFaded] = useState(false)

  useEffect(() => {
    const timeout = setTimeout(() => {
      setIsFaded(true)
    }, 100)

    return () => {
      clearTimeout(timeout)
    }
  }, [])

  return (
    <>
      <motion.div initial='hidden' whileInView='visible' viewport={{ once: true, margin: '-100px' }} variants={scrollVariants}>
        <Hero />
      </motion.div>

      <motion.div initial='hidden' whileInView='visible' viewport={{ once: true, margin: '-100px' }} variants={scrollVariants}>
        <Section />
      </motion.div>

      <motion.div initial='hidden' whileInView='visible' viewport={{ once: true, margin: '-100px' }} variants={scrollVariants}>
        <Faq />
      </motion.div>
    </>
  )
}
