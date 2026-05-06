import {
  Html, Head, Body, Container, Section,
  Text, Heading, Button, Hr, Preview, Font,
} from '@react-email/components'

interface Props {
  full_name: string
  ticketUrl: string
  topupUrl:  string
}

export default function AcceptanceEmail({ full_name, ticketUrl, topupUrl }: Props) {
  return (
    <Html>
      <Head>
        <Font
          fontFamily="DM Sans"
          fallbackFontFamily="Helvetica"
          webFont={{
            url: 'https://fonts.gstatic.com/s/dmsans/v15/rP2tp2ywxg089UriI5-g4vlH9VoD8CmcqZG40F9JadbnoEwAkJxhTmf3ZGMZpg.woff2',
            format: 'woff2',
          }}
          fontWeight={400}
          fontStyle="normal"
        />
      </Head>
      <Preview>You're in. KULTURA awaits.</Preview>
      <Body style={body}>
        <Container style={container}>

          {/* Logo */}
          <Section style={{ marginBottom: '48px' }}>
            <Text style={logo}>KULTURA</Text>
          </Section>

          <Hr style={divider} />

          {/* Selection badge */}
          <Section style={{ marginTop: '48px', marginBottom: '32px' }}>
            <Text style={badge}>YOU&apos;RE SELECTED</Text>
          </Section>

          {/* Name */}
          <Heading style={nameHeading}>{full_name},</Heading>

          {/* Body copy */}
          <Text style={bodyText}>
            We reviewed your application and your Instagram — your style stood out.
            You&apos;re invited to KULTURA.
          </Text>

          <Text style={bodyText}>
            This is not an open invitation. Your ticket is assigned to you personally.
            Do not share it. Do not forward this email.
          </Text>

          {/* CTA Buttons */}
          <Section style={{ marginTop: '40px' }}>
            <Button href={ticketUrl} style={primaryButton}>
              VIEW YOUR TICKET →
            </Button>
          </Section>

          <Section style={{ marginTop: '12px' }}>
            <Button href={topupUrl} style={secondaryButton}>
              LOAD KULTURA BALANCE →
            </Button>
          </Section>

          {/* What is Kultura Balance */}
          <Section style={{ marginTop: '40px', padding: '20px', backgroundColor: '#111110', borderRadius: '6px' }}>
            <Text style={infoLabel}>KULTURA BALANCE</Text>
            <Text style={infoText}>
              All vendors at the event accept Kultura Balance — the closed-loop credit system.
              Load your balance before the event to skip queues and pay instantly.
            </Text>
          </Section>

          <Hr style={{ ...divider, marginTop: '48px' }} />

          <Text style={footer}>
            KULTURA · Private Event · Do not forward this email
          </Text>

        </Container>
      </Body>
    </Html>
  )
}

// ── Styles ─────────────────────────────────────────────────────────────────

const body: React.CSSProperties = {
  backgroundColor: '#0a0a09',
  margin: '0',
  padding: '0',
  fontFamily: "'DM Sans', Helvetica, sans-serif",
}

const container: React.CSSProperties = {
  maxWidth: '520px',
  margin: '0 auto',
  padding: '60px 40px',
}

const logo: React.CSSProperties = {
  fontFamily: 'Helvetica, Arial, sans-serif',
  fontSize: '28px',
  fontWeight: '900',
  letterSpacing: '10px',
  color: '#e8e6e0',
  margin: '0',
}

const divider: React.CSSProperties = {
  borderColor: '#1a1a18',
  borderTopWidth: '1px',
  margin: '0',
}

const badge: React.CSSProperties = {
  fontFamily: "'DM Mono', 'Courier New', monospace",
  fontSize: '11px',
  letterSpacing: '4px',
  color: '#c8ff00',
  fontWeight: '500',
  margin: '0',
  textTransform: 'uppercase',
}

const nameHeading: React.CSSProperties = {
  color: '#e8e6e0',
  fontSize: '24px',
  fontWeight: '500',
  margin: '0 0 24px',
  lineHeight: '1.4',
}

const bodyText: React.CSSProperties = {
  color: '#8a887f',
  fontSize: '15px',
  lineHeight: '1.7',
  margin: '0 0 16px',
}

const primaryButton: React.CSSProperties = {
  display: 'block',
  backgroundColor: '#c8ff00',
  color: '#0a0a09',
  padding: '14px 28px',
  textDecoration: 'none',
  fontSize: '12px',
  fontWeight: '700',
  letterSpacing: '3px',
  borderRadius: '4px',
  textAlign: 'center',
  fontFamily: "'DM Mono', 'Courier New', monospace",
}

const secondaryButton: React.CSSProperties = {
  display: 'block',
  backgroundColor: 'transparent',
  color: '#8a887f',
  padding: '14px 28px',
  textDecoration: 'none',
  fontSize: '12px',
  letterSpacing: '3px',
  borderRadius: '4px',
  border: '1px solid #1a1a18',
  textAlign: 'center',
  fontFamily: "'DM Mono', 'Courier New', monospace",
}

const infoLabel: React.CSSProperties = {
  fontFamily: "'DM Mono', 'Courier New', monospace",
  fontSize: '10px',
  letterSpacing: '3px',
  color: '#c8ff00',
  margin: '0 0 8px',
}

const infoText: React.CSSProperties = {
  color: '#5a5850',
  fontSize: '13px',
  lineHeight: '1.6',
  margin: '0',
}

const footer: React.CSSProperties = {
  fontFamily: "'DM Mono', 'Courier New', monospace",
  color: '#2e2e2b',
  fontSize: '10px',
  letterSpacing: '2px',
  margin: '24px 0 0',
}
