import { useEffect, useState } from 'react'
import SectionModal from './SectionModal'
import OptionRadioCard from './OptionRadioCard'
import { paymentMethodsForShipment } from '../../constants/roles'

const PAYMENT_CARD_META = {
  shopify_prepaid: {
    icon: 'heroicons-outline:shopping-bag',
    hint: 'Already paid on Shopify',
  },
  bosta_cod: {
    icon: 'heroicons-outline:currency-dollar',
    hint: 'Cash on delivery via Bosta',
  },
  cash: {
    icon: 'heroicons-outline:banknotes',
    hint: 'Collected in cash',
  },
  visa: {
    icon: 'heroicons-outline:credit-card',
    hint: 'Card payment',
  },
  instapay: {
    icon: 'heroicons-outline:device-phone-mobile',
    hint: 'Instapay transfer',
  },
}

export default function EditPaymentModal({
  open,
  order,
  loading = false,
  onCancel,
  onSubmit,
}) {
  const [paymentMethod, setPaymentMethod] = useState('')
  const [bostaCodCollected, setBostaCodCollected] = useState('')
  const [isPaid, setIsPaid] = useState(false)

  useEffect(() => {
    if (!open || !order) return
    const allowed = paymentMethodsForShipment(order.shipment_method).map((m) => m.value)
    const method =
      order.payment_method && allowed.includes(order.payment_method)
        ? order.payment_method
        : ''
    setPaymentMethod(method)
    setBostaCodCollected(
      order.bosta_cod_collected === true
        ? 'true'
        : order.bosta_cod_collected === false
          ? 'false'
          : '',
    )
    setIsPaid(method === 'shopify_prepaid' ? true : Boolean(order.is_paid))
  }, [open, order])

  if (!open || !order) return null

  const paymentOptions = paymentMethodsForShipment(order.shipment_method)
  const prepaidLocksPaid = paymentMethod === 'shopify_prepaid'

  const handleConfirm = () => {
    if (!paymentMethod) return
    if (paymentMethod === 'bosta_cod' && bostaCodCollected === '') return

    onSubmit?.({
      payment_method: paymentMethod,
      bosta_cod_collected:
        paymentMethod === 'bosta_cod' ? bostaCodCollected === 'true' : null,
      is_paid: prepaidLocksPaid ? true : isPaid,
    })
  }

  return (
    <SectionModal
      open={open}
      title="Edit payment"
      message="Choose the payment method and whether money has been received."
      icon="heroicons-outline:banknotes"
      loading={loading}
      onCancel={onCancel}
      onConfirm={handleConfirm}
      confirmDisabled={
        !paymentMethod || (paymentMethod === 'bosta_cod' && bostaCodCollected === '')
      }
    >
      {!order.shipment_method ? (
        <p className="text-sm text-slate-500 mb-0">
          Set a shipment method in Fulfillment before choosing payment options.
        </p>
      ) : null}

      <div>
        <div className="form-label">Payment method</div>
        <div className="option-radio-grid-wrap" role="radiogroup" aria-label="Payment method">
          {paymentOptions.map((item) => {
            const meta = PAYMENT_CARD_META[item.value] || {}
            return (
              <OptionRadioCard
                key={item.value}
                name="payment_method"
                value={item.value}
                checked={paymentMethod === item.value}
                disabled={loading || !order.shipment_method}
                onChange={(event) => {
                  const next = event.target.value
                  setPaymentMethod(next)
                  if (next === 'shopify_prepaid') {
                    setIsPaid(true)
                    setBostaCodCollected('')
                  } else if (next !== 'bosta_cod') {
                    setBostaCodCollected('')
                    setIsPaid(false)
                  } else {
                    setIsPaid(false)
                  }
                }}
                icon={meta.icon}
                title={item.label}
                hint={meta.hint}
                compact
              />
            )
          })}
        </div>
      </div>

      {paymentMethod === 'bosta_cod' ? (
        <div>
          <div className="form-label">COD collected</div>
          <div className="option-radio-grid" role="radiogroup" aria-label="COD collected">
            <OptionRadioCard
              name="bosta_cod_collected"
              value="true"
              checked={bostaCodCollected === 'true'}
              disabled={loading}
              onChange={(event) => {
                setBostaCodCollected(event.target.value)
                setIsPaid(true)
              }}
              icon="heroicons-outline:check-circle"
              title="Collected"
              hint="Courier collected the COD"
            />
            <OptionRadioCard
              name="bosta_cod_collected"
              value="false"
              checked={bostaCodCollected === 'false'}
              disabled={loading}
              onChange={(event) => {
                setBostaCodCollected(event.target.value)
                setIsPaid(false)
              }}
              icon="heroicons-outline:x-circle"
              title="Not collected"
              hint="COD was not collected"
            />
          </div>
        </div>
      ) : null}

      {paymentMethod && paymentMethod !== 'bosta_cod' ? (
        <div>
          <div className="form-label">Payment status</div>
          <div className="option-radio-grid" role="radiogroup" aria-label="Payment status">
            <OptionRadioCard
              name="is_paid"
              value="true"
              checked={isPaid}
              disabled={loading || prepaidLocksPaid}
              onChange={() => setIsPaid(true)}
              icon="heroicons-outline:check-badge"
              title="Paid"
              hint={
                prepaidLocksPaid
                  ? 'Shopify prepaid is always paid'
                  : 'Money has been received'
              }
            />
            <OptionRadioCard
              name="is_paid"
              value="false"
              checked={!isPaid}
              disabled={loading || prepaidLocksPaid}
              onChange={() => setIsPaid(false)}
              icon="heroicons-outline:clock"
              title="Unpaid"
              hint="Waiting for payment"
            />
          </div>
        </div>
      ) : null}
    </SectionModal>
  )
}
