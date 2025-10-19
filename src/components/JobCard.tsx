import { MapPin, DollarSign, Clock, Star, Mail, ExternalLink, Zap } from 'lucide-react';
import type { Job } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

type JobCardProps = {
  job: Job;
  distance?: number;
  onQuickApply?: (job: Job) => void;
};

export default function JobCard({ job, distance, onQuickApply }: JobCardProps) {
  const { user, userType } = useAuth();
  return (
    <div className={`bg-white rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow border-2 ${
      job.is_boosted ? 'border-orange-400' : 'border-transparent'
    }`}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 flex-wrap mb-2">
            <h3 className="text-xl font-bold text-gray-900">{job.title}</h3>
            {job.is_boosted && (
              <span className="inline-flex items-center gap-1 bg-orange-100 text-orange-700 px-2 py-1 rounded-full text-xs font-semibold">
                <Star className="w-3 h-3 fill-current" />
                Featured
              </span>
            )}
          </div>
          <p className="text-gray-600 font-medium mb-3">{job.company_name}</p>

          <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600 mb-4">
            <div className="flex items-center gap-1">
              <MapPin className="w-4 h-4" />
              <span>{job.location}</span>
              {distance && <span className="text-gray-400">({distance.toFixed(1)} km)</span>}
            </div>
            <div className="flex items-center gap-1">
              <DollarSign className="w-4 h-4" />
              <span>{job.pay_rate}</span>
            </div>
            <div className="flex items-center gap-1">
              <Clock className="w-4 h-4" />
              <span className="capitalize">{job.job_type}</span>
            </div>
          </div>

          <p className="text-gray-700 mb-4 line-clamp-3">{job.description}</p>

          <div className="flex flex-wrap gap-2">
            {user && userType === 'teen' && onQuickApply ? (
              <button
                onClick={() => onQuickApply(job)}
                className="inline-flex items-center gap-1 bg-gradient-to-r from-blue-600 to-purple-600 text-white px-4 py-2 rounded-lg text-sm font-bold hover:from-blue-700 hover:to-purple-700 transition-all shadow-md"
              >
                <Zap className="w-4 h-4" />
                Quick Apply
              </button>
            ) : (
              <>
                {job.contact_email && (
                  <a
                    href={`mailto:${job.contact_email}`}
                    className="inline-flex items-center gap-1 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
                  >
                    <Mail className="w-4 h-4" />
                    Apply via Email
                  </a>
                )}
                {job.contact_link && (
                  <a
                    href={job.contact_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 bg-gray-100 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-200 transition-colors"
                  >
                    <ExternalLink className="w-4 h-4" />
                    Apply Online
                  </a>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
