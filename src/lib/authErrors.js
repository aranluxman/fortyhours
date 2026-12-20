/** Turn Supabase auth errors into plain language. */
export function friendlyAuthError(err) {
  const msg = (err?.message || '').toLowerCase()
  if (msg.includes('invalid login')) return 'That email and password don’t match. Try again or use a sign-in link.'
  if (msg.includes('email not confirmed')) return 'Confirm your email first. Check your inbox for the link we sent.'
  if (msg.includes('already registered') || msg.includes('already been registered'))
    return 'You already have an account with this email. Sign in instead.'
  if (msg.includes('rate limit') || msg.includes('too many'))
    return 'Too many attempts. Wait a minute, then try again.'
  if (msg.includes('password') && msg.includes('characters')) return 'Use a password with at least 8 characters.'
  if (msg.includes('failed to fetch')) return 'Can’t reach the server. Check your connection.'
  return err?.message || 'Something went wrong. Please try again.'
}
