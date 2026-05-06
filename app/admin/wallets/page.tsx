import { createServiceClient, createAuthServerClient } from '@/lib/supabase-server'
import { redirect } from 'next/navigation'
import AdminWalletsClient from './client'

export const dynamic = 'force-dynamic'

export default async function AdminWalletsPage() {
  const auth = await createAuthServerClient()
  const { data: { user } } = await auth.auth.getUser()
  if (!user) redirect('/login')

  const db = createServiceClient()
  const { data: profile } = await db.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role !== 'admin') redirect('/unauthorized')

  const { data: wallets } = await db
    .from('wallets')
    .select('id, token, balance, currency, is_active, created_at, applications(full_name, email), events(name)')
    .order('created_at', { ascending: false })
    .limit(200)

  return <AdminWalletsClient wallets={wallets ?? []} adminId={user.id} />
}
