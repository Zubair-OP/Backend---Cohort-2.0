import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { usePayment } from '../hook/usePayment';
import { resetPayment } from '../state/payment.slice';
import { useCart } from '../../cart/hook/useCart';

const formatCurrency = (amount, currency = 'PKR') =>
    new Intl.NumberFormat('en-PK', { style: 'currency', currency, maximumFractionDigits: 0 }).format(Number(amount) || 0);

const POLL_INTERVAL_MS = 2500;
const MAX_POLLS = 12;

const CheckCircle = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="mx-auto h-16 w-16 text-accent">
        <circle cx="12" cy="12" r="10" />
        <path d="m9 12 2 2 4-4" />
    </svg>
);

const CrossCircle = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="mx-auto h-16 w-16 text-red-500">
        <circle cx="12" cy="12" r="10" />
        <path d="m15 9-6 6M9 9l6 6" />
    </svg>
);

const Clock = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="mx-auto h-16 w-16 text-amber-500">
        <circle cx="12" cy="12" r="10" />
        <path d="M12 7v5l3 2" />
    </svg>
);

const COPY = {
    confirming: {
        title: 'Confirming your payment…',
        body: 'Waiting for Stripe to confirm the payment to our server. Please keep this page open.',
    },
    successful: {
        title: 'Payment Successful',
        body: 'Thank you for your order. Your payment has been confirmed.',
    },
    pending: {
        title: 'Payment is processing',
        body: 'Your bank is still processing the payment. Your order will be confirmed automatically, you can safely leave this page.',
    },
    failed: {
        title: 'Payment not completed',
        body: 'The payment was not completed and you have not been charged. Your cart is unchanged.',
    },
    missing: {
        title: 'No payment found',
        body: 'We could not find this payment. If you were charged, it will appear in your orders shortly.',
    },
};

const PaymentSuccess = () => {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const [params] = useSearchParams();
    const { handleGetPaymentStatus } = usePayment();
    const { handleGetCart } = useCart();
    const paymentId = params.get('paymentId');
    const redirectStatus = params.get('redirect_status');

    const [state, setState] = useState(paymentId ? 'confirming' : 'missing');
    const [payment, setPayment] = useState(null);

    useEffect(() => {
        if (!paymentId) return undefined;
        if (redirectStatus === 'failed') {
            setState('failed');
            return undefined;
        }

        let cancelled = false;
        let timer;
        let polls = 0;

        const poll = async () => {
            polls += 1;
            try {
                const { payment: latest, stripeStatus } = await handleGetPaymentStatus(paymentId);
                if (cancelled) return;
                setPayment(latest);

                if (latest.status === 'successful') {
                    setState('successful');
                    dispatch(resetPayment());
                    handleGetCart().catch(() => {});
                    return;
                }
                if (
                    latest.status === 'failed' ||
                    latest.status === 'cancelled' ||
                    stripeStatus === 'requires_payment_method' ||
                    stripeStatus === 'canceled'
                ) {
                    setState('failed');
                    return;
                }
            } catch (error) {
                if (cancelled) return;
                if (error?.status === 404) {
                    setState('missing');
                    return;
                }
            }

            if (polls >= MAX_POLLS) {
                setState('pending');
                return;
            }
            timer = setTimeout(poll, POLL_INTERVAL_MS);
        };

        poll();
        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [paymentId, redirectStatus]);

    const copy = COPY[state];
    const amount = payment?.price?.amount;

    return (
        <div className="min-h-screen bg-cream text-text-primary">
            <header className="sticky top-0 z-30 px-4 pt-4 md:px-8">
                <div className="mx-auto max-w-5xl">
                    <nav className="glass rounded-full px-5 py-3 md:px-8 md:py-3.5">
                        <div className="flex items-center">
                            <button
                                onClick={() => navigate('/')}
                                className="flex items-center gap-1 text-sm font-bold tracking-[0.25em] text-black"
                            >
                                <span className="rounded-full border border-black/10 bg-white/50 px-2 py-0.5 text-xs">SN</span>
                                <span className="text-xs tracking-[0.3em]">ITCH</span>
                            </button>
                        </div>
                    </nav>
                </div>
            </header>

            <main className="mx-auto max-w-md px-4 py-16 text-center md:px-6" aria-live="polite">
                {state === 'confirming' ? (
                    <span className="mx-auto block h-14 w-14 animate-spin rounded-full border-2 border-accent border-t-transparent" />
                ) : state === 'failed' || state === 'missing' ? (
                    <CrossCircle />
                ) : state === 'pending' ? (
                    <Clock />
                ) : (
                    <CheckCircle />
                )}

                <h1 className="mt-6 font-serif text-xl font-medium text-text-primary">{copy.title}</h1>
                <p className="mt-2.5 text-sm text-text-secondary">{copy.body}</p>

                {amount > 0 && state !== 'failed' && (
                    <p className="mt-2 text-base font-semibold text-accent">
                        {formatCurrency(amount, payment?.price?.currency)}
                    </p>
                )}

                {state === 'successful' && (
                    <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-medium text-emerald-700">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        Verified with Stripe{payment?.confirmedBy === 'webhook' ? ' (webhook)' : ''}
                    </p>
                )}

                {paymentId && state !== 'missing' && (
                    <p className="mt-4 text-[11px] text-text-muted">
                        Order ref: <span className="font-mono">{paymentId}</span>
                    </p>
                )}

                <div className="mt-8 space-y-2.5">
                    {state === 'failed' ? (
                        <button
                            onClick={() => navigate('/checkout')}
                            className="btn-magnetic w-full rounded-full bg-bg-dark py-3 text-xs font-medium uppercase tracking-wider text-white transition-all duration-600 ease-premium hover:bg-black active:scale-[0.98]"
                        >
                            Try Again
                        </button>
                    ) : null}
                    <button
                        onClick={() => navigate('/')}
                        className={`w-full rounded-full py-3 text-xs font-medium uppercase tracking-wider transition-all duration-600 ease-premium active:scale-[0.98] ${
                            state === 'failed'
                                ? 'border border-border-light text-text-secondary hover:border-bg-dark hover:text-black'
                                : 'btn-magnetic bg-bg-dark text-white hover:bg-black'
                        }`}
                    >
                        Continue Shopping
                    </button>
                </div>
            </main>
        </div>
    );
};

export default PaymentSuccess;
