import { useState } from 'react';
import { X, CreditCard, Zap, Loader } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { PRICING } from '../lib/payments';

type PaymentModalProps = {
  isOpen: boolean;
  onClose: () => void;
  type: 'boost' | 'post_credit';
  jobId?: string;
  employerId: string;
  onSuccess: () => void;
};

export default function PaymentModal({ isOpen, onClose, type, jobId, employerId, onSuccess }: PaymentModalProps) {
  const [selectedOption, setSelectedOption] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const boostOptions = [
    { tier: '7-day', price: PRICING.boosts['7-day'], label: '7-Day Boost', description: 'Featured for 1 week' },
    { tier: '14-day', price: PRICING.boosts['14-day'], label: '14-Day Boost', description: 'Featured for 2 weeks' },
    { tier: '30-day', price: PRICING.boosts['30-day'], label: '30-Day Boost', description: 'Featured for 1 month', badge: 'Best Value' }
  ];

  const creditOptions = [
    { quantity: 3, price: PRICING.postCredits[3], label: '3 Credits', pricePerPost: (PRICING.postCredits[3] / 3).toFixed(2), description: 'Starter Pack' },
    { quantity: 10, price: PRICING.postCredits[10], label: '10 Credits', pricePerPost: (PRICING.postCredits[10] / 10).toFixed(2), badge: '7% Off', description: 'Save $2.00' },
    { quantity: 25, price: PRICING.postCredits[25], label: '25 Credits', pricePerPost: (PRICING.postCredits[25] / 25).toFixed(2), badge: 'Popular', description: 'Save $10.00' },
    { quantity: 50, price: PRICING.postCredits[50], label: '50 Credits', pricePerPost: (PRICING.postCredits[50] / 50).toFixed(2), badge: 'Best Value', description: 'Save $30.00' }
  ];

  const options = type === 'boost' ? boostOptions : creditOptions;

  async function handleCheckout() {
    if (!selectedOption) {
      setError('Please select an option');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const option = options.find(o =>
        type === 'boost' ? (o as any).tier === selectedOption : (o as any).quantity === parseInt(selectedOption)
      );

      if (!option) throw new Error('Invalid option selected');

      // Create transaction record
      const { data: transaction, error: txnError } = await supabase
        .from('transactions')
        .insert({
          employer_id: employerId,
          amount: option.price,
          currency: 'USD',
          type: type,
          quantity: type === 'boost' ? 1 : parseInt(selectedOption),
          status: 'pending',
          metadata: type === 'boost' ? { job_id: jobId, tier: selectedOption } : { credits: selectedOption }
        })
        .select()
        .single();

      if (txnError) throw txnError;

      // In production, redirect to Stripe Checkout
      // For now, simulate payment success
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Update transaction to completed
      await supabase
        .from('transactions')
        .update({ status: 'completed' })
        .eq('id', transaction.id);

      if (type === 'boost' && jobId) {
        // Apply boost to job
        const boostExpiry = new Date();
        const days = parseInt(selectedOption.split('-')[0]);
        boostExpiry.setDate(boostExpiry.getDate() + days);

        await supabase
          .from('jobs')
          .update({
            is_boosted: true,
            boost_tier: selectedOption,
            boost_expires_at: boostExpiry.toISOString()
          })
          .eq('id', jobId);
      } else if (type === 'post_credit') {
        // Add credits to employer
        const { data: credits } = await supabase
          .from('post_credits')
          .select('*')
          .eq('employer_id', employerId)
          .single();

        await supabase
          .from('post_credits')
          .update({
            credits_purchased: (credits?.credits_purchased || 0) + parseInt(selectedOption),
            last_purchase_at: new Date().toISOString()
          })
          .eq('employer_id', employerId);
      }

      // Update employer spend
      await supabase.rpc('increment', {
        table_name: 'employers',
        row_id: employerId,
        column_name: 'total_spend',
        increment_by: option.price
      });

      onSuccess();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">
              {type === 'boost' ? 'Boost Your Job' : 'Buy Post Credits'}
            </h2>
            <p className="text-gray-600 text-sm mt-1">
              {type === 'boost'
                ? 'Get more visibility and applications'
                : 'Purchase credits to post more jobs'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6">
          <div className="space-y-3 mb-6">
            {type === 'boost' ? (
              boostOptions.map((option) => (
                <button
                  key={option.tier}
                  onClick={() => setSelectedOption(option.tier)}
                  className={`w-full text-left p-4 rounded-xl border-2 transition-all ${
                    selectedOption === option.tier
                      ? 'border-blue-600 bg-blue-50'
                      : 'border-gray-200 hover:border-blue-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                        selectedOption === option.tier ? 'bg-blue-600' : 'bg-gray-100'
                      }`}>
                        <Zap className={`w-6 h-6 ${
                          selectedOption === option.tier ? 'text-white' : 'text-gray-600'
                        }`} />
                      </div>
                      <div>
                        <h3 className="font-bold text-gray-900">{option.label}</h3>
                        <p className="text-sm text-gray-600">{option.description}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-gray-900">${option.price}</p>
                      {option.badge && (
                        <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full font-medium">
                          {option.badge}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              ))
            ) : (
              creditOptions.map((option) => (
                <button
                  key={option.quantity}
                  onClick={() => setSelectedOption(option.quantity.toString())}
                  className={`w-full text-left p-4 rounded-xl border-2 transition-all ${
                    selectedOption === option.quantity.toString()
                      ? 'border-blue-600 bg-blue-50'
                      : 'border-gray-200 hover:border-blue-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                        selectedOption === option.quantity.toString() ? 'bg-blue-600' : 'bg-gray-100'
                      }`}>
                        <CreditCard className={`w-6 h-6 ${
                          selectedOption === option.quantity.toString() ? 'text-white' : 'text-gray-600'
                        }`} />
                      </div>
                      <div>
                        <h3 className="font-bold text-gray-900">{option.label}</h3>
                        <p className="text-sm text-gray-600">${option.pricePerPost} per credit</p>
                        {(option as any).description && (
                          <p className="text-xs text-green-600 font-medium mt-1">{(option as any).description}</p>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-gray-900">${option.price}</p>
                      {option.badge && (
                        <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full font-medium">
                          {option.badge}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>

          {error && (
            <div className="mb-4 bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
            <h4 className="font-bold text-blue-900 mb-2">
              {type === 'boost' ? 'Boost Benefits:' : 'Credit Benefits:'}
            </h4>
            <ul className="text-sm text-blue-800 space-y-1">
              {type === 'boost' ? (
                <>
                  <li>✓ Featured at top of search results</li>
                  <li>✓ Gold badge on job listing</li>
                  <li>✓ 3-5x more visibility</li>
                  <li>✓ Priority in map view</li>
                </>
              ) : (
                <>
                  <li>✓ No expiration date</li>
                  <li>✓ Use credits anytime</li>
                  <li>✓ Better value with bulk purchase</li>
                  <li>✓ Secure payment via Stripe</li>
                </>
              )}
            </ul>
          </div>

          <button
            onClick={handleCheckout}
            disabled={loading || !selectedOption}
            className="w-full bg-blue-600 text-white py-4 rounded-xl font-bold text-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader className="w-5 h-5 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <CreditCard className="w-5 h-5" />
                Proceed to Payment
              </>
            )}
          </button>

          <p className="text-center text-xs text-gray-500 mt-4">
            Secure payment powered by Stripe • 256-bit SSL encryption
          </p>
        </div>
      </div>
    </div>
  );
}
