/// <reference types="npm:@types/react@18.3.1" />
import * as React from 'npm:react@18.3.1'
import {
  Body, Container, Head, Heading, Hr, Html, Preview, Section, Text,
} from 'npm:@react-email/components@0.0.22'
import type { TemplateEntry } from './registry.ts'

const SITE_NAME = 'NUSE'

interface NewSignupNotificationProps {
  name?: string
  phone?: string
  signedUpAt?: string
  language?: string
}

const NewSignupNotificationEmail = ({
  name,
  phone,
  signedUpAt,
  language,
}: NewSignupNotificationProps) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>New {SITE_NAME} signup: {name || 'unknown'}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={h1}>🎉 New {SITE_NAME} signup</Heading>
        <Text style={text}>A new user just created an account.</Text>
        <Section style={card}>
          <Text style={row}><strong>Name:</strong> {name || '—'}</Text>
          <Text style={row}><strong>Phone:</strong> {phone || '—'}</Text>
          <Text style={row}><strong>Language:</strong> {language || '—'}</Text>
          <Text style={row}><strong>Signed up:</strong> {signedUpAt || '—'}</Text>
        </Section>
        <Hr style={hr} />
        <Text style={footer}>Sent automatically by {SITE_NAME}.</Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: NewSignupNotificationEmail,
  subject: (data: Record<string, unknown>) =>
    `New NUSE signup: ${data?.name || 'user'}`,
  displayName: 'New signup notification',
  previewData: {
    name: 'Ama Mensah',
    phone: '+233 24 123 4567',
    signedUpAt: '2026-04-19 14:32 UTC',
    language: 'ee',
  },
} satisfies TemplateEntry

const main = {
  backgroundColor: '#ffffff',
  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
}
const container = { padding: '24px', maxWidth: '560px' }
const h1 = { fontSize: '22px', fontWeight: 'bold', color: '#1a1a1a', margin: '0 0 16px' }
const text = { fontSize: '14px', color: '#55575d', lineHeight: '1.5', margin: '0 0 16px' }
const card = {
  backgroundColor: '#faf6ee',
  borderRadius: '12px',
  padding: '16px 20px',
  margin: '16px 0',
}
const row = { fontSize: '14px', color: '#1a1a1a', margin: '6px 0' }
const hr = { borderColor: '#eee', margin: '24px 0' }
const footer = { fontSize: '12px', color: '#999', margin: 0 }
