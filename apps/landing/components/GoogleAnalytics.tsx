'use client'

import Script from 'next/script'

export default function GoogleAnalytics() {
  return (
    <>
      <Script strategy='afterInteractive' src={`https://www.googletagmanager.com/gtag/js?id=G-FP1LHG533G`} />
    </>
  )
}
