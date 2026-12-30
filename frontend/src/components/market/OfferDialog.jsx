import { useState } from 'react'
import { toast } from 'react-toastify'
import { Field, Modal } from '../admin/AdminUi'
import { btn, input } from '../admin/styles'
import { useMutation } from '../../hooks/useApi'
import { errorMessage } from '../../lib/api'
import { formatMoney } from '../../lib/format'

// Hộp nhập giá, dùng cho người mua trả giá và người bán báo giá lại.
export default function OfferDialog({ title, intro, price, min, max, withMessage = false, submitText, request, onClose, onDone }) {
  const [amount, setAmount] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const { busy, run } = useMutation()
  const presets = [0.95, 0.9, 0.85, 0.8].map((ratio) => Math.round((price * ratio) / 1000) * 1000).filter((value, index, list) => value >= min && value <= max && list.indexOf(value) === index)

  const submit = async (event) => {
    event.preventDefault()
    const value = Number(amount)
    if (!Number.isSafeInteger(value) || value < min || value > max) {
      setError(`Nhập giá từ ${formatMoney(min)} đến ${formatMoney(max)}`)
      return
    }
    setError('')
    try {
      const result = await run(request.method, request.url, request.body(value, message.trim()))
      toast.success(result.message)
      onDone()
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <Modal
      open
      title={title}
      onClose={onClose}
      size="max-w-md"
      footer={
        <>
          <button type="button" className={btn.secondary} onClick={onClose}>Hủy</button>
          <button type="submit" form="offer-form" className={btn.primary} disabled={busy}>{submitText}</button>
        </>
      }
    >
      <form id="offer-form" onSubmit={submit} className="space-y-4" noValidate>
        <p className="text-sm leading-6 text-slate-600">{intro}</p>
        <Field label="Giá của bạn (đồng)" error={error} hint={amount && Number(amount) > 0 ? formatMoney(amount) : `Giá đang bán ${formatMoney(price)}`}>
          <input
            autoFocus
            inputMode="numeric"
            value={amount}
            onChange={(event) => setAmount(event.target.value.replace(/\D/g, '').slice(0, 13))}
            className={`${input} b-num !py-3 !text-xl font-semibold`}
          />
        </Field>
        {presets.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {presets.map((value) => (
              <button key={value} type="button" onClick={() => setAmount(String(value))} className="b-num rounded-full border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:border-emerald-600 hover:text-emerald-800">
                {formatMoney(value)}
              </button>
            ))}
          </div>
        )}
        {withMessage && (
          <Field label="Lời nhắn (không bắt buộc)">
            <textarea rows={2} maxLength={300} value={message} onChange={(event) => setMessage(event.target.value)} className={input} placeholder="Ví dụ: mình có thể đến lấy trong hôm nay" />
          </Field>
        )}
      </form>
    </Modal>
  )
}
