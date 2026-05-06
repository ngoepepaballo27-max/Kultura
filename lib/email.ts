import { Resend } from 'resend'
import { render } from '@react-email/render'
import AcceptanceEmail from '@/emails/AcceptanceEmail'

const resend = new Resend(process.env.RESEND_API_KEY)

const FROM = 'KULTURA <onboarding@resend.dev>'

export async function sendAcceptanceEmail(params: {
  to: string
  full_name: string
  ticketUrl: string
  topupUrl: string
}) {
  const html = await render(
    AcceptanceEmail({
      full_name: params.full_name,
      ticketUrl: params.ticketUrl,
      topupUrl: params.topupUrl,
    })
  )

  return resend.emails.send({
    from: FROM,
    to: params.to,
    subject: "You're in. — KULTURA",
    html,
  })
}
