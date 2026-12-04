import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from '@iconify/react'
import Spinner from './Spinner'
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

export default function PaidOrderModal({
  open,
  order,
  loading = false,
  onCancel,
  onSubmit,
}) {
  const [paymentMethod, setPaymentMethod] = useState('')
  const [bostaCodCollected, setBostaCodCollected] = useState('')

  useEffect(() => {
    if (!open || !order) return

    const allowed = paymentMethodsForShipment(order.shipment_method).map((m) => m.value)
    const current =
      order.payment_method && allowed.includes(order.payment_method)
        ? order.payment_method
        : ''

    setPaymentMethod(current)
    setBostaCodCollected(
      order.bosta_cod_collected === true
        ? 'true'
        : order.bosta_cod_collected === false
          ? 'false'
          : '',
    )
  }, [open, order])

  if (!open || !order) return null

  const paymentOptions = paymentMethodsForShipment(order.shipment_method)

  const handleConfirm = () => {
    if (!paymentMethod) return
    if (paymentMethod === 'bosta_cod' && bostaCodCollected === '') return

    const payload = {
      payment_method: paymentMethod,
    }
    if (paymentMethod === 'bosta_cod') {
      payload.bosta_cod_collected = bostaCodCollected === 'true'
    } else {
      payload.bosta_cod_collected = null
    }
    onSubmit?.(payload)
  }

  return createPortal(
    <div
      className="confirm-modal-root"
      role="dialog"
      aria-modal="true"
      aria-labelledby="paid-order-modal-title"
      aria-busy={loading}
    >
      <div
        className="confirm-modal-backdrop"
        onClick={loading ? undefined : onCancel}
      />

      <div className="confirm-modal-panel confirm-modal-panel-form">
        <div className="confirm-modal-header">
          <div className="confirm-modal-header-main">
            <div className="confirm-modal-icon confirm-modal-icon-default">
              <Icon icon="heroicons-outline:banknotes" className="text-xl" />
            </div>
            <div>
              <h4 id="paid-order-modal-title" className="confirm-modal-title">
                Mark as paid
              </h4>
              <p className="confirm-modal-message">
                Confirm how this order was paid before closing it out.
                {order.is_paid
                  ? ' This order is already marked as paid; closing will set status to Paid.'
                  : ' This will also mark the order as paid.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            className="confirm-modal-close"
            onClick={onCancel}
            disabled={loading}
            aria-label="Close"
          >
            <Icon icon="heroicons-outline:x" className="text-xl" />
          </button>
        </div>

        <div className="confirm-modal-body space-y-4">
          <div>
            <div className="form-label">Payment method</div>
            {paymentOptions.length === 0 ? (
              <p className="text-sm text-slate-500 mb-0">
                Set shipment method on fulfill before marking paid.
              </p>
            ) : (
              <div
                className="option-radio-grid-wrap"
                role="radiogroup"
                aria-label="Payment method"
              >
                {paymentOptions.map((item) => {
                  const meta = PAYMENT_CARD_META[item.value] || {}
                  return (
                    <OptionRadioCard
                      key={item.value}
                      name="payment_method"
                      value={item.value}
                      checked={paymentMethod === item.value}
                      disabled={loading}
                      onChange={(event) => {
                        setPaymentMethod(event.target.value)
                        if (event.target.value !== 'bosta_cod') {
                          setBostaCodCollected('')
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
            )}
          </div>

          {paymentMethod === 'bosta_cod' ? (
            <div>
              <div className="form-label">COD collected</div>
              <div
                className="option-radio-grid"
                role="radiogroup"
                aria-label="COD collected"
              >
                <OptionRadioCard
                  name="bosta_cod_collected"
                  value="true"
                  checked={bostaCodCollected === 'true'}
                  disabled={loading}
                  onChange={(event) => setBostaCodCollected(event.target.value)}
                  icon="heroicons-outline:check-circle"
                  title="Collected"
                  hint="Courier collected the COD"
                />
                <OptionRadioCard
                  name="bosta_cod_collected"
                  value="false"
                  checked={bostaCodCollected === 'false'}
                  disabled={loading}
                  onChange={(event) => setBostaCodCollected(event.target.value)}
                  icon="heroicons-outline:x-circle"
                  title="Not collected"
                  hint="COD was not collected"
                />
              </div>
            </div>
          ) : null}
        </div>

        <div className="confirm-modal-footer">
          <button
            type="button"
            className="btn btn-outline-dark btn-sm confirm-modal-cancel"
            onClick={onCancel}
            disabled={loading}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-sm btn-success confirm-modal-confirm-btn"
            onClick={handleConfirm}
            disabled={loading}
            aria-busy={loading}
          >
            {loading ? (
              <Spinner
                size="sm"
                label="Mark Paid"
                className="confirm-modal-btn-spinner"
              />
            ) : (
              'Mark Paid'
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
