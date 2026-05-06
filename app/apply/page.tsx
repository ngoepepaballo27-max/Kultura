'use client'

import { useState, FormEvent } from 'react'

const EVENT_ID = process.env.NEXT_PUBLIC_EVENT_ID!

type FormState = 'idle' | 'submitting' | 'success' | 'error'

interface FormData {
  full_name: string
  email: string
  instagram: string
  reason: string
}

export default function ApplyPage() {
  const [state, setState] = useState<FormState>('idle')
  const [errors, setErrors] = useState<Partial<FormData>>({})
  const [apiError, setApiError] = useState('')
  const [form, setForm] = useState<FormData>({
    full_name: '',
    email: '',
    instagram: '',
    reason: '',
  })

  function validate(): boolean {
    const e: Partial<FormData> = {}
    if (form.full_name.trim().length < 2) e.full_name = 'Enter your full name'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Enter a valid email'
    if (form.reason.trim().length < 20) e.reason = 'Write at least 20 characters'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!validate()) return

    setState('submitting')
    setApiError('')

    try {
      const res = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, event_id: EVENT_ID }),
      })

      const data = await res.json()

      if (res.status === 409) {
        setApiError('An application with this email has already been submitted.')
        setState('error')
        return
      }

      if (!res.ok) {
        setApiError(data.error ?? 'Something went wrong. Please try again.')
        setState('error')
        return
      }

      setState('success')
    } catch {
      setApiError('Network error. Please check your connection and try again.')
      setState('error')
    }
  }

  if (state === 'success') {
    return (
      <main className="min-h-dvh bg-k-bg flex items-center justify-center px-6">
        <div className="w-full max-w-md text-center">
          <div className="w-px h-20 bg-k-accent mx-auto mb-10" />
          <h1 className="font-display text-6xl tracking-widest text-k-text mb-4">
            RECEIVED
          </h1>
          <p className="text-k-sub font-mono text-sm tracking-wide leading-relaxed">
            Your application is under review.<br />
            We will contact you at {form.email}<br />
            if you are selected.
          </p>
          <div className="w-px h-20 bg-k-border mx-auto mt-10" />
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-dvh bg-k-bg flex items-center justify-center px-6 py-16">
      <div className="w-full max-w-lg">

        {/* Header */}
        <div className="mb-14">
          <div className="font-mono text-xs tracking-widest text-k-muted uppercase mb-6">
            Private Event
          </div>
          <h1 className="font-display text-7xl tracking-widest text-k-text leading-none mb-4">
            KULTURA
          </h1>
          <div className="w-12 h-px bg-k-accent" />
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-6">

          <div>
            <label className="k-label">Full Name</label>
            <input
              type="text"
              className="k-input"
              placeholder="As on your ID"
              value={form.full_name}
              onChange={e => { setForm(f => ({ ...f, full_name: e.target.value })); setErrors(er => ({ ...er, full_name: undefined })) }}
              autoComplete="name"
            />
            {errors.full_name && <p className="mt-1.5 text-k-red font-mono text-xs">{errors.full_name}</p>}
          </div>

          <div>
            <label className="k-label">Email</label>
            <input
              type="email"
              className="k-input"
              placeholder="you@example.com"
              value={form.email}
              onChange={e => { setForm(f => ({ ...f, email: e.target.value })); setErrors(er => ({ ...er, email: undefined })) }}
              autoComplete="email"
            />
            {errors.email && <p className="mt-1.5 text-k-red font-mono text-xs">{errors.email}</p>}
          </div>

          <div>
            <label className="k-label">Instagram <span className="text-k-muted normal-case">(optional)</span></label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-k-muted font-mono text-sm">@</span>
              <input
                type="text"
                className="k-input pl-8"
                placeholder="handle"
                value={form.instagram}
                onChange={e => setForm(f => ({ ...f, instagram: e.target.value }))}
              />
            </div>
          </div>

          <div>
            <label className="k-label">
              Why do you want to be at KULTURA?
            </label>
            <textarea
              className="k-input resize-none"
              rows={5}
              placeholder="Tell us about yourself and why you should be there..."
              value={form.reason}
              onChange={e => { setForm(f => ({ ...f, reason: e.target.value })); setErrors(er => ({ ...er, reason: undefined })) }}
            />
            <div className="flex justify-between mt-1.5">
              {errors.reason
                ? <p className="text-k-red font-mono text-xs">{errors.reason}</p>
                : <span />
              }
              <span className={`font-mono text-xs ${form.reason.length < 20 ? 'text-k-muted' : 'text-k-accent'}`}>
                {form.reason.length}
              </span>
            </div>
          </div>

          {apiError && (
            <div className="bg-red-950/40 border border-k-red/30 rounded px-4 py-3">
              <p className="text-k-red font-mono text-xs">{apiError}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={state === 'submitting'}
            className="k-btn-primary w-full"
          >
            {state === 'submitting' ? 'SUBMITTING...' : 'APPLY FOR ACCESS'}
          </button>

          <p className="text-center text-k-muted font-mono text-xs leading-relaxed">
            Applications are reviewed manually.<br />
            Not everyone will be selected.
          </p>
        </form>
      </div>
    </main>
  )
}
