import { createAuthServerClient } from '@/lib/supabase-server'
import { createServiceClient } from '@/lib/supabase-server'
import { redirect } from 'next/navigation'
import AdminApplicationsClient from './client'

export const dynamic = 'force-dynamic'

export default async function AdminApplicationsPage() {
  const auth = await createAuthServerClient()
  const { data: { user } } = await auth.auth.getUser()
  if (!user) redirect('/login')

  const db = createServiceClient()

  const { data: profile } = await db
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'admin') redirect('/unauthorized')

  const { data: applications } = await db
    .from('applications')
    .select('*, events(name)')
    .order('created_at', { ascending: false })
    .limit(200)

  return <AdminApplicationsClient applications={applications ?? []} />
}
