/// <reference types="npm:@types/react@18.3.1" />
import * as React from 'npm:react@18.3.1'

export interface TemplateEntry {
  component: React.ComponentType<Record<string, unknown>>
  subject: string | ((data: Record<string, unknown>) => string)
  to?: string
  displayName?: string
  previewData?: Record<string, unknown>
}

import { template as newSignupNotification } from './new-signup-notification.tsx'

export const TEMPLATES: Record<string, TemplateEntry> = {
  'new-signup-notification': newSignupNotification,
}
