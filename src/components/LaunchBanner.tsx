import { useEffect, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { supabase } from '../lib/supabase';

export default function LaunchBanner() {
  const [show, setShow] = useState(false);
  const [message, setMessage] = useState('');
  const [daysRemaining, setDaysRemaining] = useState(0);
  const [isActive, setIsActive] = useState(false);

  useEffect(() => {
    loadLaunchSettings();
  }, []);

  async function loadLaunchSettings() {
    const { data } = await supabase
      .from('system_config')
      .select('*')
      .eq('key', 'launch_settings')
      .maybeSingle();

    if (data) {
      const settings = data.value;
      const launchDate = new Date(settings.launch_date);
      const freeMonths = settings.free_months || 6;
      const endDate = new Date(launchDate);
      endDate.setMonth(endDate.getMonth() + freeMonths);

      const now = new Date();
      const daysLeft = Math.max(0, Math.ceil((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));

      setDaysRemaining(daysLeft);
      setIsActive(daysLeft > 0);

      if (daysLeft > 0) {
        setMessage(`🎉 Jobly Launch Offer: Post up to 30 jobs free until ${endDate.toLocaleDateString()}! ${daysLeft} days remaining. Boosts always paid!`);
      } else {
        setMessage('Posting jobs now requires a paid plan. Boosts remain available anytime.');
      }

      setShow(true);
    }
  }

  const handleDismiss = () => {
    setShow(false);
    sessionStorage.setItem('banner-dismissed', 'true');
  };

  if (!show || sessionStorage.getItem('banner-dismissed')) {
    return null;
  }

  return (
    <div className={`${
      isActive
        ? 'bg-gradient-to-r from-blue-600 to-purple-600'
        : 'bg-gradient-to-r from-gray-700 to-gray-900'
    } text-white py-3 px-4 relative z-50`}>
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-1">
          <Sparkles className="w-5 h-5 flex-shrink-0" />
          <p className="text-sm sm:text-base font-medium">{message}</p>
        </div>
        <button
          onClick={handleDismiss}
          className="p-1 hover:bg-white hover:bg-opacity-20 rounded transition-colors flex-shrink-0"
          aria-label="Dismiss banner"
        >
          <X className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
