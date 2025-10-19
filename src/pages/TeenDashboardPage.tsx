import { useEffect, useState } from 'react';
import { Briefcase, Award, BookmarkIcon, TrendingUp, User, Upload, MapPin, Star } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase, Job, Application, TeenProfile } from '../lib/supabase';
import { getJobRecommendations } from '../lib/ai';
import JobCard from '../components/JobCard';
import QuickApplyModal from '../components/QuickApplyModal';

type TeenDashboardPageProps = {
  onNavigate: (page: string) => void;
};

export default function TeenDashboardPage({ onNavigate }: TeenDashboardPageProps) {
  const { user, teenProfile, refreshProfile, loading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<'overview' | 'applications' | 'saved' | 'profile'>('overview');
  const [applications, setApplications] = useState<Application[]>([]);
  const [savedJobs, setSavedJobs] = useState<Job[]>([]);
  const [recommendedJobs, setRecommendedJobs] = useState<(Job & { matchScore: number })[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [showQuickApply, setShowQuickApply] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      onNavigate('select-account');
      return;
    }
    if (user && teenProfile) {
      loadDashboardData();
    }
  }, [user, teenProfile, authLoading]);

  async function loadDashboardData() {
    if (!teenProfile) return;

    const [appsData, savedData, jobsData] = await Promise.all([
      supabase.from('applications').select('*').eq('teen_id', teenProfile.id).order('applied_at', { ascending: false }),
      supabase.from('saved_jobs').select('job_id').eq('teen_id', teenProfile.id),
      supabase.from('jobs').select('*').eq('is_approved', true)
    ]);

    if (appsData.data) setApplications(appsData.data);

    if (savedData.data && savedData.data.length > 0) {
      const savedJobIds = savedData.data.map(s => s.job_id);
      const { data: jobs } = await supabase
        .from('jobs')
        .select('*')
        .in('id', savedJobIds);
      if (jobs) setSavedJobs(jobs);
    }

    if (jobsData.data && teenProfile) {
      const recommendations = getJobRecommendations(teenProfile, jobsData.data);
      setRecommendedJobs(recommendations);
    }

    setLoading(false);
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

  if (!teenProfile) return null;

  const completionPercentage = calculateProfileCompletion(teenProfile);
  const nextLevel = Math.floor((teenProfile.level + 1) * 100);
  const progressToNextLevel = ((teenProfile.gamification_points % 100) / 100) * 100;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Welcome back, {teenProfile.full_name}!
          </h1>
          <p className="text-gray-600 mt-2">Your personalized job search dashboard</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <Briefcase className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{applications.length}</p>
                <p className="text-sm text-gray-600">Applications</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                <Award className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">Level {teenProfile.level}</p>
                <p className="text-sm text-gray-600">{teenProfile.gamification_points} points</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                <BookmarkIcon className="w-5 h-5 text-orange-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{savedJobs.length}</p>
                <p className="text-sm text-gray-600">Saved Jobs</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{recommendedJobs.length}</p>
                <p className="text-sm text-gray-600">Matches</p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm mb-8">
          <div className="border-b border-gray-200 px-6">
            <nav className="flex gap-8">
              <button
                onClick={() => setActiveTab('overview')}
                className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === 'overview'
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                Overview
              </button>
              <button
                onClick={() => setActiveTab('applications')}
                className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === 'applications'
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                Applications ({applications.length})
              </button>
              <button
                onClick={() => setActiveTab('saved')}
                className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === 'saved'
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                Saved Jobs ({savedJobs.length})
              </button>
              <button
                onClick={() => setActiveTab('profile')}
                className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === 'profile'
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                Profile
              </button>
            </nav>
          </div>

          <div className="p-6">
            {activeTab === 'overview' && (
              <OverviewTab
                teenProfile={teenProfile}
                recommendedJobs={recommendedJobs}
                applications={applications}
                completionPercentage={completionPercentage}
                progressToNextLevel={progressToNextLevel}
                nextLevel={nextLevel}
              />
            )}

            {activeTab === 'applications' && (
              <ApplicationsTab applications={applications} loading={loading} />
            )}

            {activeTab === 'saved' && (
              <SavedJobsTab savedJobs={savedJobs} loading={loading} />
            )}

            {activeTab === 'profile' && (
              <ProfileTab
                teenProfile={teenProfile}
                completionPercentage={completionPercentage}
                refreshProfile={refreshProfile}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function calculateProfileCompletion(profile: TeenProfile): number {
  let completed = 0;
  const total = 8;

  if (profile.full_name) completed++;
  if (profile.resume_url) completed++;
  if (profile.profile_picture_url) completed++;
  if (profile.skills && profile.skills.length > 0) completed++;
  if (profile.interests && profile.interests.length > 0) completed++;
  if (profile.bio) completed++;
  if (profile.location) completed++;
  if (profile.phone) completed++;

  return Math.round((completed / total) * 100);
}

function OverviewTab({
  teenProfile,
  recommendedJobs,
  applications,
  completionPercentage,
  progressToNextLevel,
  nextLevel
}: any) {
  return (
    <div className="space-y-6">
      {completionPercentage < 100 && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-6">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h3 className="font-bold text-gray-900 mb-1">Complete Your Profile</h3>
              <p className="text-sm text-gray-600">
                {completionPercentage}% complete - Finish your profile to get better job matches!
              </p>
            </div>
            <div className="text-2xl font-bold text-blue-600">{completionPercentage}%</div>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all"
              style={{ width: `${completionPercentage}%` }}
            />
          </div>
        </div>
      )}

      <div className="bg-gradient-to-r from-purple-50 to-pink-50 border border-purple-200 rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-bold text-gray-900 mb-1">Level {teenProfile.level}</h3>
            <p className="text-sm text-gray-600">
              {teenProfile.gamification_points} points · {100 - (teenProfile.gamification_points % 100)} to Level {teenProfile.level + 1}
            </p>
          </div>
          <Award className="w-10 h-10 text-purple-600" />
        </div>
        <div className="w-full bg-white bg-opacity-50 rounded-full h-2">
          <div
            className="bg-purple-600 h-2 rounded-full transition-all"
            style={{ width: `${progressToNextLevel}%` }}
          />
        </div>
      </div>

      <div>
        <h3 className="text-xl font-bold text-gray-900 mb-4">Recommended For You</h3>
        {recommendedJobs.length === 0 ? (
          <p className="text-gray-600 text-center py-8">
            Complete your profile to see personalized job recommendations!
          </p>
        ) : (
          <div className="space-y-4">
            {recommendedJobs.slice(0, 3).map((job) => (
              <div key={job.id} className="relative">
                <div className="absolute -left-2 -top-2 bg-green-500 text-white px-2 py-1 rounded-full text-xs font-bold z-10">
                  {job.matchScore}% Match
                </div>
                <JobCard
                  job={job}
                  onQuickApply={(job) => {
                    setSelectedJob(job);
                    setShowQuickApply(true);
                  }}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {applications.length > 0 && (
        <div>
          <h3 className="text-xl font-bold text-gray-900 mb-4">Recent Applications</h3>
          <div className="space-y-3">
            {applications.slice(0, 3).map((app) => (
              <div key={app.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-semibold text-gray-900">Application #{app.id.slice(0, 8)}</p>
                  <p className="text-sm text-gray-600">
                    Applied {new Date(app.applied_at).toLocaleDateString()}
                  </p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                  app.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                  app.status === 'viewed' ? 'bg-blue-100 text-blue-700' :
                  app.status === 'accepted' ? 'bg-green-100 text-green-700' :
                  'bg-red-100 text-red-700'
                }`}>
                  {app.status.charAt(0).toUpperCase() + app.status.slice(1)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function ApplicationsTab({ applications, loading }: any) {
  if (loading) {
    return <div className="text-center py-12 text-gray-500">Loading applications...</div>;
  }

  if (applications.length === 0) {
    return (
      <div className="text-center py-12">
        <Briefcase className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h3 className="text-xl font-bold text-gray-900 mb-2">No applications yet</h3>
        <p className="text-gray-600">Start applying to jobs to see them here!</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {applications.map((app: Application) => (
        <div key={app.id} className="border border-gray-200 rounded-lg p-6">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h4 className="font-bold text-gray-900 mb-1">Application</h4>
              <p className="text-sm text-gray-600">
                Applied {new Date(app.applied_at).toLocaleDateString()} at {new Date(app.applied_at).toLocaleTimeString()}
              </p>
            </div>
            <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
              app.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
              app.status === 'viewed' ? 'bg-blue-100 text-blue-700' :
              app.status === 'accepted' ? 'bg-green-100 text-green-700' :
              'bg-red-100 text-red-700'
            }`}>
              {app.status.charAt(0).toUpperCase() + app.status.slice(1)}
            </span>
          </div>
          {app.cover_note && (
            <div className="bg-gray-50 rounded-lg p-4">
              <p className="text-sm text-gray-700 italic">"{app.cover_note}"</p>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function SavedJobsTab({ savedJobs, loading }: any) {
  if (loading) {
    return <div className="text-center py-12 text-gray-500">Loading saved jobs...</div>;
  }

  if (savedJobs.length === 0) {
    return (
      <div className="text-center py-12">
        <BookmarkIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h3 className="text-xl font-bold text-gray-900 mb-2">No saved jobs</h3>
        <p className="text-gray-600">Save jobs you're interested in to view them later!</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {savedJobs.map((job: Job) => (
        <JobCard key={job.id} job={job} />
      ))}
    </div>
  );
}

function ProfileTab({ teenProfile, completionPercentage, refreshProfile }: any) {
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({
    bio: teenProfile.bio || '',
    location: teenProfile.location || '',
    phone: teenProfile.phone || '',
    skills: teenProfile.skills?.join(', ') || '',
    interests: teenProfile.interests?.join(', ') || ''
  });
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    setSaving(true);
    const { error } = await supabase
      .from('teen_profiles')
      .update({
        bio: formData.bio,
        location: formData.location,
        phone: formData.phone,
        skills: formData.skills.split(',').map(s => s.trim()).filter(s => s),
        interests: formData.interests.split(',').map(s => s.trim()).filter(s => s)
      })
      .eq('id', teenProfile.id);

    if (!error) {
      await refreshProfile();
      setEditing(false);
    }
    setSaving(false);
  }

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-gray-900">Profile Strength</h3>
          <span className="text-2xl font-bold text-blue-600">{completionPercentage}%</span>
        </div>
        <div className="w-full bg-white bg-opacity-50 rounded-full h-3">
          <div
            className="bg-blue-600 h-3 rounded-full transition-all"
            style={{ width: `${completionPercentage}%` }}
          />
        </div>
      </div>

      <div className="border-t border-gray-200 pt-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-bold text-gray-900">Personal Information</h3>
          {!editing && (
            <button
              onClick={() => setEditing(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700"
            >
              Edit Profile
            </button>
          )}
        </div>

        {editing ? (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Bio</label>
              <textarea
                value={formData.bio}
                onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                rows={4}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                placeholder="Tell employers about yourself..."
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Location</label>
              <input
                type="text"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                placeholder="e.g., Sydney, NSW"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Phone</label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                placeholder="04XX XXX XXX"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Skills (comma-separated)
              </label>
              <input
                type="text"
                value={formData.skills}
                onChange={(e) => setFormData({ ...formData, skills: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                placeholder="e.g., customer service, teamwork, communication"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Interests (comma-separated)
              </label>
              <input
                type="text"
                value={formData.interests}
                onChange={(e) => setFormData({ ...formData, interests: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                placeholder="e.g., retail, food service, tutoring"
              />
            </div>

            <div className="flex gap-3 pt-4">
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex-1 bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
              <button
                onClick={() => setEditing(false)}
                className="px-6 py-3 border border-gray-300 rounded-lg font-semibold text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <p className="text-sm font-semibold text-gray-600 mb-1">Full Name</p>
              <p className="text-gray-900">{teenProfile.full_name}</p>
            </div>
            {teenProfile.bio && (
              <div>
                <p className="text-sm font-semibold text-gray-600 mb-1">Bio</p>
                <p className="text-gray-900">{teenProfile.bio}</p>
              </div>
            )}
            {teenProfile.location && (
              <div>
                <p className="text-sm font-semibold text-gray-600 mb-1">Location</p>
                <p className="text-gray-900">{teenProfile.location}</p>
              </div>
            )}
            {teenProfile.phone && (
              <div>
                <p className="text-sm font-semibold text-gray-600 mb-1">Phone</p>
                <p className="text-gray-900">{teenProfile.phone}</p>
              </div>
            )}
            {teenProfile.skills && teenProfile.skills.length > 0 && (
              <div>
                <p className="text-sm font-semibold text-gray-600 mb-2">Skills</p>
                <div className="flex flex-wrap gap-2">
                  {teenProfile.skills.map((skill: string, idx: number) => (
                    <span key={idx} className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-sm font-medium">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {teenProfile.interests && teenProfile.interests.length > 0 && (
              <div>
                <p className="text-sm font-semibold text-gray-600 mb-2">Interests</p>
                <div className="flex flex-wrap gap-2">
                  {teenProfile.interests.map((interest: string, idx: number) => (
                    <span key={idx} className="bg-purple-100 text-purple-700 px-3 py-1 rounded-full text-sm font-medium">
                      {interest}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {showQuickApply && selectedJob && (
        <QuickApplyModal
          job={selectedJob}
          onClose={() => {
            setShowQuickApply(false);
            setSelectedJob(null);
          }}
        />
      )}
    </div>
  );
}
