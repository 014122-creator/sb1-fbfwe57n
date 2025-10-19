import { useEffect, useState } from 'react';
import { Search, MapPin, Briefcase, TrendingUp, Users, Shield } from 'lucide-react';
import { supabase, Job } from '../lib/supabase';
import { getUserLocation, calculateDistance, UserLocation } from '../lib/location';
import JobCard from '../components/JobCard';
import QuickApplyModal from '../components/QuickApplyModal';
import { useAuth } from '../contexts/AuthContext';

type HomePageProps = {
  onNavigate: (page: string) => void;
};

export default function HomePage({ onNavigate }: HomePageProps) {
  const { userType, isAdmin } = useAuth();
  const [featuredJobs, setFeaturedJobs] = useState<Job[]>([]);
  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [showQuickApply, setShowQuickApply] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadFeaturedJobs();
    detectLocation();
  }, []);

  async function loadFeaturedJobs() {
    const { data, error } = await supabase
      .from('jobs')
      .select('*')
      .eq('is_approved', true)
      .eq('is_boosted', true)
      .order('created_at', { ascending: false })
      .limit(3);

    if (!error && data) {
      setFeaturedJobs(data);
    }
    setLoading(false);
  }

  async function detectLocation() {
    const location = await getUserLocation();
    setUserLocation(location);
  }

  const getDistance = (job: Job) => {
    if (!userLocation) return undefined;
    return calculateDistance(
      userLocation.latitude,
      userLocation.longitude,
      job.latitude,
      job.longitude
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <div className="text-center max-w-3xl mx-auto">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-gray-900 mb-6 leading-tight">
            Find jobs near you — <span className="text-blue-600">fast</span>
          </h1>
          <p className="text-xl text-gray-600 mb-8">
            Your first step into the working world. Discover casual, part-time, and online jobs perfect for teens.
          </p>
          <button
            onClick={() => onNavigate('browse')}
            className="inline-flex items-center gap-2 bg-blue-600 text-white px-8 py-4 rounded-xl text-lg font-semibold hover:bg-blue-700 transition-colors shadow-lg hover:shadow-xl"
          >
            <Search className="w-5 h-5" />
            Browse All Jobs
          </button>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4">
              <MapPin className="w-6 h-6 text-blue-600" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">Location-Based</h3>
            <p className="text-gray-600">
              Find jobs close to home, school, or anywhere you want to work.
            </p>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mb-4">
              <Briefcase className="w-6 h-6 text-green-600" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">Teen-Friendly</h3>
            <p className="text-gray-600">
              All jobs are suitable for teenagers looking for their first work experience.
            </p>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center mb-4">
              <TrendingUp className="w-6 h-6 text-orange-600" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">Real Opportunities</h3>
            <p className="text-gray-600">
              From retail to tutoring, find genuine jobs that fit your schedule.
            </p>
          </div>
        </div>
      </section>

      {featuredJobs.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-3xl font-bold text-gray-900">Featured Jobs</h2>
            <button
              onClick={() => onNavigate('browse')}
              className="text-blue-600 font-medium hover:text-blue-700 transition-colors"
            >
              View all →
            </button>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
            {loading ? (
              <div className="col-span-full text-center py-12 text-gray-500">
                Loading featured jobs...
              </div>
            ) : (
              featuredJobs.map((job) => (
                <JobCard
                  key={job.id}
                  job={job}
                  distance={getDistance(job)}
                  onQuickApply={(job) => {
                    setSelectedJob(job);
                    setShowQuickApply(true);
                  }}
                />
              ))
            )}
          </div>
        </section>
      )}

      <section className="bg-blue-600 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <Users className="w-16 h-16 mx-auto mb-6 opacity-90" />
          <h2 className="text-3xl font-bold mb-4">Are you an employer?</h2>
          <p className="text-xl text-blue-100 mb-8 max-w-2xl mx-auto">
            Post jobs for free and connect with motivated teens in your area. Boost your listings to reach more candidates.
          </p>
          <button
            onClick={() => onNavigate('login')}
            className="bg-white text-blue-600 px-8 py-4 rounded-xl text-lg font-semibold hover:bg-blue-50 transition-colors shadow-lg"
          >
            Get Started
          </button>
        </div>
      </section>

      {(userType === 'admin' || isAdmin) && (
        <div className="fixed bottom-4 right-4 z-50">
          <button
            onClick={() => onNavigate('dashboard')}
            className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-blue-600 text-white px-6 py-3 rounded-xl font-bold shadow-lg hover:shadow-xl transition-all hover:scale-105"
          >
            <Shield className="w-5 h-5" />
            Admin Portal
          </button>
        </div>
      )}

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
