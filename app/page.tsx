import { redirect } from 'next/navigation'

// Root redirects to the public application form
export default function RootPage() {
  redirect('/apply')
}
