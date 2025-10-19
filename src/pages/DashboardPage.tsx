import { useEffect, useState } from 'react';
import { Plus, Edit, Trash2, Star, Clock, MapPin, DollarSign, Eye, Users, CheckCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase, Job } from '../lib/supabase';
import PaymentModal from '../components/PaymentModal';

type DashboardPageProps = {
  onNavigate: (page: string) => void;
};

export default function DashboardPage({ onNavigate }: DashboardPageProps) {
  const { user, employer, loading: authLoading } = useAuth();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [showPostForm, setShowPostForm] = useState(false);
  const [editingJob, setEditingJob] = useState<Job | null>(null);
  const [viewingApplications, setViewingApplications] = useState<Job | null>(null);
  const [credits, setCredits] = useState(0);
  const [isInFreePeriod, setIsInFreePeriod] = useState(false);
  const [boostingJob, setBoostingJob] = useState<Job | null>(null);
  const [buyingCredits, setBuyingCredits] = useState(false);

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      onNavigate('login');
      return;
    }

    if (employer) {
      loadJobs();
    }
  }, [user, employer, authLoading]);

  async function loadJobs() {
    if (!user) return;

    const [jobsResult, employerResult, creditsResult] = await Promise.all([
      supabase
        .from('jobs')
        .select('*')
        .eq('employer_id', user.id)
        .order('created_at', { ascending: false }),
      supabase
        .from('employers')
        .select('free_period_ends_at')
        .eq('id', user.id)
        .single(),
      supabase
        .from('post_credits')
        .select('credits_remaining')
        .eq('employer_id', user.id)
        .maybeSingle()
    ]);

    if (!jobsResult.error && jobsResult.data) {
      setJobs(jobsResult.data);
    }

    if (employerResult.data) {
      const freePeriodEndsAt = employerResult.data.free_period_ends_at;
      setIsInFreePeriod(freePeriodEndsAt && new Date(freePeriodEndsAt) > new Date());
    }

    if (creditsResult.data) {
      setCredits(creditsResult.data.credits_remaining || 0);
    }

    setLoading(false);
  }

  async function handleDelete(jobId: string) {
    if (!confirm('Are you sure you want to delete this job?')) return;

    const { error } = await supabase.from('jobs').delete().eq('id', jobId);

    if (!error) {
      setJobs(jobs.filter((j) => j.id !== jobId));
    }
  }

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-xl text-gray-600">Loading...</div>
        </div>
      </div>
    );
  }

  if (!user || !employer) {
    return null;
  }

  if (authLoading || !employer) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Welcome back, {employer.company_name}
          </h1>
          <p className="text-gray-600 mt-2">Manage your job postings</p>
        </div>

        {isInFreePeriod ? (
          <div className="bg-gradient-to-r from-green-50 to-blue-50 border border-green-200 rounded-xl p-6 mb-6">
            <div className="flex items-center gap-3">
              <CheckCircle className="w-6 h-6 text-green-600" />
              <div>
                <h3 className="font-bold text-gray-900">Free Period Active</h3>
                <p className="text-sm text-gray-600">Post unlimited jobs during the free period!</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200 rounded-xl p-6 mb-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <DollarSign className="w-6 h-6 text-blue-600" />
                <div>
                  <h3 className="font-bold text-gray-900">Post Credits</h3>
                  <p className="text-sm text-gray-600">
                    You have <span className="font-bold text-blue-600">{credits}</span> credits remaining
                  </p>
                  <p className="text-xs text-gray-500 mt-1">1 credit = 1 job position</p>
                </div>
              </div>
              {credits < 5 && (
                <button
                  onClick={() => setBuyingCredits(true)}
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-700 transition-colors"
                >
                  Buy Credits
                </button>
              )}
            </div>
          </div>
        )}

        <div className="bg-white rounded-xl shadow-sm p-6 mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-gray-900 mb-2">Your Job Listings</h2>
              <p className="text-gray-600">
                {jobs.length} active {jobs.length === 1 ? 'listing' : 'listings'}
              </p>
            </div>
            <button
              onClick={() => {
                setShowPostForm(true);
                setEditingJob(null);
              }}
              className="inline-flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors"
            >
              <Plus className="w-5 h-5" />
              Post New Job
            </button>
          </div>
        </div>

        {showPostForm && (
          <JobForm
            job={editingJob}
            employerId={user.id}
            companyName={employer.company_name}
            onClose={() => {
              setShowPostForm(false);
              setEditingJob(null);
            }}
            onSuccess={() => {
              setShowPostForm(false);
              setEditingJob(null);
              loadJobs();
            }}
          />
        )}

        {loading ? (
          <div className="text-center py-12 text-gray-500">Loading your jobs...</div>
        ) : jobs.length === 0 ? (
          <div className="bg-white rounded-xl p-12 text-center shadow-sm">
            <Plus className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-gray-900 mb-2">No jobs posted yet</h3>
            <p className="text-gray-600 mb-6">
              Create your first job listing to start connecting with talented teens
            </p>
            <button
              onClick={() => setShowPostForm(true)}
              className="bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors"
            >
              Post Your First Job
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {jobs.map((job) => (
              <div
                key={job.id}
                className={`bg-white rounded-xl p-6 shadow-sm border-2 ${
                  job.is_boosted ? 'border-orange-400' : 'border-transparent'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap mb-2">
                      <h3 className="text-xl font-bold text-gray-900">{job.title}</h3>
                      {job.is_boosted && (
                        <span className="inline-flex items-center gap-1 bg-orange-100 text-orange-700 px-2 py-1 rounded-full text-xs font-semibold">
                          <Star className="w-3 h-3 fill-current" />
                          Boosted
                        </span>
                      )}
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-semibold ${
                          job.is_approved
                            ? 'bg-green-100 text-green-700'
                            : 'bg-yellow-100 text-yellow-700'
                        }`}
                      >
                        {job.is_approved ? 'Approved' : 'Pending Review'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600 mb-3">
                      <div className="flex items-center gap-1">
                        <MapPin className="w-4 h-4" />
                        <span>{job.location}</span>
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

                    <p className="text-gray-700 line-clamp-2 mb-3">{job.description}</p>

                    <div className="flex flex-wrap items-center gap-4 text-sm">
                      <div className="flex items-center gap-1 text-gray-600">
                        <Eye className="w-4 h-4" />
                        <span>{job.view_count || 0} views</span>
                      </div>
                      <div className="flex items-center gap-1 text-blue-600 font-medium">
                        <Users className="w-4 h-4" />
                        <span>{job.application_count || 0} applications</span>
                      </div>
                      {job.positions_available && (
                        <div className="flex items-center gap-1 text-green-600 font-medium">
                          <CheckCircle className="w-4 h-4" />
                          <span>
                            {(job.positions_available - (job.positions_filled || 0))} / {job.positions_available} available
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    {!job.is_boosted && job.is_approved && (
                      <button
                        onClick={() => setBoostingJob(job)}
                        className="p-2 text-gray-600 hover:text-orange-600 hover:bg-orange-50 rounded-lg transition-colors"
                        title="Boost Job"
                      >
                        <Star className="w-5 h-5" />
                      </button>
                    )}
                    {job.application_count > 0 && (
                      <button
                        onClick={() => setViewingApplications(job)}
                        className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="View Applications"
                      >
                        <Users className="w-5 h-5" />
                      </button>
                    )}
                    <button
                      onClick={() => {
                        setEditingJob(job);
                        setShowPostForm(true);
                      }}
                      className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                      title="Edit"
                    >
                      <Edit className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => handleDelete(job.id)}
                      className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {viewingApplications && (
        <ApplicationsModal
          job={viewingApplications}
          onClose={() => setViewingApplications(null)}
          onRefresh={loadJobs}
        />
      )}

      {boostingJob && (
        <PaymentModal
          isOpen={true}
          onClose={() => setBoostingJob(null)}
          type="boost"
          jobId={boostingJob.id}
          employerId={user.id}
          onSuccess={() => {
            setBoostingJob(null);
            loadJobs();
          }}
        />
      )}

      {buyingCredits && (
        <PaymentModal
          isOpen={true}
          onClose={() => setBuyingCredits(false)}
          type="post_credit"
          employerId={user.id}
          onSuccess={() => {
            setBuyingCredits(false);
            loadJobs();
          }}
        />
      )}
    </div>
  );
}

type JobFormProps = {
  job: Job | null;
  employerId: string;
  companyName: string;
  onClose: () => void;
  onSuccess: () => void;
};

function JobForm({ job, employerId, companyName, onClose, onSuccess }: JobFormProps) {
  const [formData, setFormData] = useState({
    title: job?.title || '',
    description: job?.description || '',
    job_type: job?.job_type || 'casual',
    pay_rate: job?.pay_rate || '',
    location: job?.location || '',
    full_address: job?.full_address || '',
    latitude: job?.latitude || -33.8688,
    longitude: job?.longitude || 151.2093,
    contact_email: job?.contact_email || '',
    contact_link: job?.contact_link || '',
    positions_available: job?.positions_available || 1,
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [verifyingAddress, setVerifyingAddress] = useState(false);
  const [addressVerified, setAddressVerified] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const positionsRequired = formData.positions_available || 1;

      // Only check credits if creating a new job
      if (!job) {
        // Check if employer is in free period
        const { data: employer } = await supabase
          .from('employers')
          .select('free_period_ends_at')
          .eq('id', employerId)
          .single();

        const isInFreePeriod = employer?.free_period_ends_at && new Date(employer.free_period_ends_at) > new Date();

        if (!isInFreePeriod) {
          // Check if employer has enough credits
          const { data: credits } = await supabase
            .from('post_credits')
            .select('credits_remaining')
            .eq('employer_id', employerId)
            .maybeSingle();

          const availableCredits = credits?.credits_remaining || 0;

          if (availableCredits < positionsRequired) {
            throw new Error(
              `Not enough credits. You need ${positionsRequired} credits for ${positionsRequired} position(s), but only have ${availableCredits}.`
            );
          }

          // Deduct credits
          await supabase
            .from('post_credits')
            .update({ credits_remaining: availableCredits - positionsRequired })
            .eq('employer_id', employerId);
        }
      }

      // Geocode the full address
      let latitude = formData.latitude;
      let longitude = formData.longitude;

      if (formData.full_address) {
        const { geocodeAddress } = await import('../lib/location');
        const coords = await geocodeAddress(formData.full_address);
        if (coords) {
          latitude = coords.lat;
          longitude = coords.lng;
        }
      }

      const jobData = {
        ...formData,
        latitude,
        longitude,
        employer_id: employerId,
        company_name: companyName,
        is_approved: false,
      };

      if (job) {
        const { error } = await supabase
          .from('jobs')
          .update(jobData)
          .eq('id', job.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('jobs').insert(jobData);
        if (error) throw error;
      }

      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="bg-white rounded-xl shadow-sm p-6 mb-8">
      <h3 className="text-xl font-bold text-gray-900 mb-6">
        {job ? 'Edit Job' : 'Post New Job'}
      </h3>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Job Title
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Job Type
            </label>
            <select
              value={formData.job_type}
              onChange={(e) => setFormData({ ...formData, job_type: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent"
            >
              <option value="casual">Casual</option>
              <option value="part-time">Part-Time</option>
              <option value="online">Online/Remote</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Pay Rate (per hour)
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-700 font-medium">$</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={formData.pay_rate.replace('$', '').replace('/hour', '').trim()}
                onChange={(e) => setFormData({ ...formData, pay_rate: `$${e.target.value}/hour` })}
                placeholder="16.00"
                className="w-full pl-8 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Full Address *
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={formData.full_address}
                onChange={(e) => {
                  setFormData({ ...formData, full_address: e.target.value, location: e.target.value });
                  setAddressVerified(false);
                }}
                placeholder="e.g., 123 Main St, Bondi Junction, NSW 2022"
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                required
              />
              <button
                type="button"
                onClick={async () => {
                  if (!formData.full_address) {
                    setError('Please enter an address first');
                    return;
                  }
                  setVerifyingAddress(true);
                  setError('');
                  try {
                    const { geocodeAddress } = await import('../lib/location');
                    const coords = await geocodeAddress(formData.full_address);
                    if (coords) {
                      setFormData({ ...formData, latitude: coords.lat, longitude: coords.lng });
                      setAddressVerified(true);
                      setError('');
                    } else {
                      setError('Could not find this address. Please check and try again.');
                      setAddressVerified(false);
                    }
                  } catch (err) {
                    setError('Error verifying address');
                    setAddressVerified(false);
                  } finally {
                    setVerifyingAddress(false);
                  }
                }}
                disabled={verifyingAddress}
                className={`px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${
                  addressVerified
                    ? 'bg-green-600 text-white'
                    : 'bg-blue-600 text-white hover:bg-blue-700'
                }`}
              >
                {verifyingAddress ? 'Checking...' : addressVerified ? '✓ Verified' : 'Verify'}
              </button>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              {addressVerified
                ? '✓ Address verified and will appear on the map'
                : 'Include street number, suburb, state and postcode for best results'}
            </p>
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Description
          </label>
          <textarea
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            rows={4}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent"
            required
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Contact Email
            </label>
            <input
              type="email"
              value={formData.contact_email}
              onChange={(e) => setFormData({ ...formData, contact_email: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Application Link (optional)
            </label>
            <input
              type="url"
              value={formData.contact_link}
              onChange={(e) => setFormData({ ...formData, contact_link: e.target.value })}
              placeholder="https://..."
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Number of Positions Available
          </label>
          <input
            type="number"
            min="1"
            value={formData.positions_available}
            onChange={(e) => setFormData({ ...formData, positions_available: parseInt(e.target.value) || 1 })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent"
            required
          />
        </div>

        {!job && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <Star className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-gray-900">Want to stand out?</p>
                <p className="text-sm text-gray-600 mt-1">
                  After posting your job, you can boost it to appear at the top of search results for 30 days
                </p>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="flex gap-3 pt-4">
          <button
            type="submit"
            disabled={loading}
            className="flex-1 bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50"
          >
            {loading ? 'Saving...' : job ? 'Update Job' : 'Post Job'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-3 border border-gray-300 rounded-lg font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}

type ApplicationsModalProps = {
  job: Job;
  onClose: () => void;
  onRefresh: () => void;
};

function ApplicationsModal({ job, onClose, onRefresh }: ApplicationsModalProps) {
  const [applications, setApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadApplications();
  }, [job.id]);

  async function loadApplications() {
    const { data } = await supabase
      .from('applications')
      .select(`
        *,
        teen_profiles (
          full_name,
          email,
          phone,
          bio,
          skills,
          availability
        )
      `)
      .eq('job_id', job.id)
      .order('created_at', { ascending: false });

    if (data) {
      setApplications(data);
    }
    setLoading(false);
  }

  async function markAsHired(applicationId: string) {
    const remainingPositions = (job.positions_available || 1) - (job.positions_filled || 0);

    if (remainingPositions <= 0) {
      alert('All positions for this job have been filled!');
      return;
    }

    const { error: appError } = await supabase
      .from('applications')
      .update({ employer_status: 'hired' })
      .eq('id', applicationId);

    if (appError) {
      alert('Error updating application');
      return;
    }

    const { error: jobError } = await supabase
      .from('jobs')
      .update({
        positions_filled: (job.positions_filled || 0) + 1
      })
      .eq('id', job.id);

    if (!jobError) {
      await loadApplications();
      onRefresh();
    }
  }

  async function markAsRejected(applicationId: string) {
    await supabase
      .from('applications')
      .update({ employer_status: 'rejected' })
      .eq('id', applicationId);

    await loadApplications();
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Applications</h2>
            <p className="text-gray-600">{job.title}</p>
            {job.positions_available && (
              <p className="text-sm text-green-600 font-medium mt-1">
                {(job.positions_available - (job.positions_filled || 0))} / {job.positions_available} positions available
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="text-center py-12 text-gray-600">Loading applications...</div>
          ) : applications.length === 0 ? (
            <div className="text-center py-12 text-gray-600">No applications yet</div>
          ) : (
            <div className="space-y-4">
              {applications.map((app) => (
                <div key={app.id} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-bold text-gray-900">{app.teen_profiles?.full_name || 'Anonymous'}</h3>
                      <p className="text-sm text-gray-600">{app.teen_profiles?.email}</p>
                      {app.teen_profiles?.phone && (
                        <p className="text-sm text-gray-600">{app.teen_profiles.phone}</p>
                      )}
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      app.employer_status === 'hired' ? 'bg-green-100 text-green-700' :
                      app.employer_status === 'rejected' ? 'bg-red-100 text-red-700' :
                      'bg-yellow-100 text-yellow-700'
                    }`}>
                      {app.employer_status || 'pending'}
                    </span>
                  </div>

                  {app.teen_profiles?.bio && (
                    <p className="text-sm text-gray-700 mb-2">{app.teen_profiles.bio}</p>
                  )}

                  {app.cover_note && (
                    <div className="mb-3">
                      <p className="text-sm font-medium text-gray-700 mb-1">Cover Note:</p>
                      <p className="text-sm text-gray-600">{app.cover_note}</p>
                    </div>
                  )}

                  {app.teen_profiles?.skills && app.teen_profiles.skills.length > 0 && (
                    <div className="mb-3">
                      <p className="text-sm font-medium text-gray-700 mb-1">Skills:</p>
                      <div className="flex flex-wrap gap-2">
                        {app.teen_profiles.skills.map((skill: string, idx: number) => (
                          <span key={idx} className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs">
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {!app.employer_status || app.employer_status === 'pending' ? (
                    <div className="flex gap-2 mt-3">
                      <button
                        onClick={() => markAsHired(app.id)}
                        className="flex-1 bg-green-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-green-700 transition-colors"
                      >
                        Mark as Hired
                      </button>
                      <button
                        onClick={() => markAsRejected(app.id)}
                        className="flex-1 bg-gray-300 text-gray-700 px-4 py-2 rounded-lg font-medium hover:bg-gray-400 transition-colors"
                      >
                        Reject
                      </button>
                    </div>
                  ) : null}

                  <p className="text-xs text-gray-500 mt-2">
                    Applied: {new Date(app.created_at).toLocaleDateString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
