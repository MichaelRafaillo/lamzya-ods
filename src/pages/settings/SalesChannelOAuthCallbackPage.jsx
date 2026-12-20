import { useEffect } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { LoadingBlock } from '../../components/ui/Spinner'
import { ROUTES } from '../../constants/routes'
import { useToast } from '../../contexts/ToastContext'

/**
 * Receives the backend OAuth redirect:
 *   /sales-channels/:providerKey/oauth-callback?status=success|error&message=...
 *
 * Shows a toast and immediately navigates to the detail page.
 */
export default function SalesChannelOAuthCallbackPage() {
  const { providerKey } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const toast = useToast()

  useEffect(() => {
    const status = searchParams.get('status')
    const message = searchParams.get('message')

    if (status === 'success') {
      toast.success(message || 'Channel connected successfully.')
    } else if (status === 'error') {
      toast.danger(message || 'OAuth connection failed. Please try again.')
    }

    navigate(ROUTES.SALES_CHANNEL(providerKey), { replace: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return <LoadingBlock label="Finishing connection…" />
}
