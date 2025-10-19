import { useEffect, useState } from 'react';
import { MapPin, Filter, X, Briefcase, Map, List } from 'lucide-react';
import { supabase, Job } from '../lib/supabase';
import { getUserLocation, calculateDistance, UserLocation } from '../lib/location';
import JobCard from '../components/JobCard';
import JobMap from '../components/JobMap';
import QuickApplyModal from '../components/QuickApplyModal';

export default function BrowsePage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [filteredJobs, setFilteredJobs] = useState<Job[]>([]);
  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedType, setSelectedType] = useState<string>('all');
  const [maxDistance, setMaxDistance] = useState<number>(20);
  const [locationEnabled, setLocationEnabled] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [showQuickApply, setShowQuickApply] = useState(false);

  useEffect(() => {
    loadJobs();
    detectLocation();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [jobs, selectedType, maxDistance, userLocation, locationEnabled]);

  async function loadJobs() {
    const { data, error } = await supabase
      .from('jobs')
      .select('*')
      .eq('is_approved', true)
      .order('is_boosted', { ascending: false })
      .order('created_at', { ascending: false });

    if (!error && data) {
      setJobs(data);
    }
    setLoading(false);
  }

  async function detectLocation() {
    const location = await getUserLocation();
    if (location) {
      setUserLocation(location);
      setLocationEnabled(true);
    }
  }

  function applyFilters() {
    let filtered = [...jobs];

    if (selectedType !== 'all') {
      filtered = filtered.filter((job) => job.job_type === selectedType);
    }

    if (locationEnabled && userLocation) {
      filtered = filtered
        .filter((job) => job.latitude !== null && job.longitude !== null)
        .map((job) => ({
          job,
          distance: calculateDistance(
            userLocation.latitude,
            userLocation.longitude,
            job.latitude!,
            job.longitude!
          ),
        }))
        .filter(({ distance }) => distance <= maxDistance)
        .sort((a, b) => {
          if (a.job.is_boosted && !b.job.is_boosted) return -1;
          if (!a.job.is_boosted && b.job.is_boosted) return 1;
          return a.distance - b.distance;
        })
        .map(({ job }) => job);
    }

    setFilteredJobs(filtered);
  }

  const jobTypes = [
    { value: 'all', label: 'All Types' },
    { value: 'casual', label: 'Casual' },
    { value: 'part-time', label: 'Part-Time' },
    { value: 'online', label: 'Online/Remote' },
  ];

  const getDistance = (job: Job) => {
    if (!userLocation || !locationEnabled || !job.latitude || !job.longitude) return undefined;
    return calculateDistance(
      userLocation.latitude,
      userLocation.longitude,
      job.latitude,
      job.longitude
    );
  };

  const handleQuickApply = (job: Job) => {
    setSelectedJob(job);
    setShowQuickApply(true);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b sticky top-16 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Browse Jobs</h1>
              <p className="text-gray-600 mt-1">
                {filteredJobs.length} {filteredJobs.length === 1 ? 'job' : 'jobs'} available
                {locationEnabled && ' near you'}
              </p>
            </div>
            <div className="flex gap-2">
              <div className="flex bg-gray-100 rounded-lg p-1">
                <button
                  onClick={() => setViewMode('list')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                    viewMode === 'list' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-600'
                  }`}
                >
                  <List className="w-4 h-4" />
                  List
                </button>
                <button
                  onClick={() => setViewMode('map')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                    viewMode === 'map' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-600'
                  }`}
                >
                  <Map className="w-4 h-4" />
                  Map
                </button>
              </div>
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="sm:hidden flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg font-medium"
              >
                <Filter className="w-4 h-4" />
                Filters
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          <aside
            className={`lg:w-64 ${
              showFilters ? 'block' : 'hidden lg:block'
            } bg-white rounded-xl p-6 shadow-sm h-fit sticky top-32`}
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold text-gray-900">Filters</h2>
              {showFilters && (
                <button
                  onClick={() => setShowFilters(false)}
                  className="lg:hidden p-1"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>

            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                Job Type
              </label>
              <div className="space-y-2">
                {jobTypes.map((type) => (
                  <button
                    key={type.value}
                    onClick={() => setSelectedType(type.value)}
                    className={`w-full text-left px-4 py-2 rounded-lg font-medium transition-colors ${
                      selectedType === type.value
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {type.label}
                  </button>
                ))}
              </div>
            </div>

            {userLocation && (
              <div className="mb-6">
                <div className="flex items-center justify-between mb-3">
                  <label className="text-sm font-semibold text-gray-700">
                    Distance
                  </label>
                  <button
                    onClick={() => setLocationEnabled(!locationEnabled)}
                    className={`text-xs font-medium px-2 py-1 rounded ${
                      locationEnabled
                        ? 'bg-green-100 text-green-700'
                        : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {locationEnabled ? 'ON' : 'OFF'}
                  </button>
                </div>
                <div className="space-y-2">
                  <input
                    type="range"
                    min="5"
                    max="50"
                    step="5"
                    value={maxDistance}
                    onChange={(e) => setMaxDistance(Number(e.target.value))}
                    disabled={!locationEnabled}
                    className="w-full"
                  />
                  <p className="text-sm text-gray-600 text-center">
                    Within {maxDistance} km
                  </p>
                </div>
              </div>
            )}

            {!userLocation && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <MapPin className="w-5 h-5 text-blue-600 mb-2" />
                <p className="text-sm text-blue-900 font-medium mb-1">
                  Enable location
                </p>
                <p className="text-xs text-blue-700">
                  Allow location access to see jobs near you
                </p>
              </div>
            )}
          </aside>

          <main className="flex-1">
            {loading ? (
              <div className="text-center py-12 text-gray-500">
                Loading jobs...
              </div>
            ) : filteredJobs.length === 0 ? (
              <div className="bg-white rounded-xl p-12 text-center shadow-sm">
                <Briefcase className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-xl font-bold text-gray-900 mb-2">
                  No jobs found
                </h3>
                <p className="text-gray-600">
                  Try adjusting your filters or check back later
                </p>
              </div>
            ) : viewMode === 'list' ? (
              <div className="space-y-4">
                {filteredJobs.map((job) => (
                  <JobCard
                    key={job.id}
                    job={job}
                    distance={getDistance(job)}
                    onQuickApply={handleQuickApply}
                  />
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-xl shadow-sm" style={{ height: '600px', width: '100%' }}>
                <JobMap
                  jobs={filteredJobs}
                  userLocation={userLocation}
                  onJobSelect={handleQuickApply}
                />
              </div>
            )}
          </main>
        </div>
      </div>

      {selectedJob && (
        <QuickApplyModal
          isOpen={showQuickApply}
          onClose={() => {
            setShowQuickApply(false);
            setSelectedJob(null);
          }}
          job={selectedJob}
        />
      )}
    </div>
  );
}
