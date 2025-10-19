import { Heart, Shield, Target, Sparkles } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-16">
          <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 mb-6">
            About Jobly
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Your first step into the working world — the smart way
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm p-8 sm:p-12 mb-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Our Mission</h2>
          <p className="text-gray-700 leading-relaxed mb-4">
            Jobly was created to help teenagers find safe, local job opportunities that fit their lives.
            We understand that finding your first job can be overwhelming, so we've made it simple and
            straightforward.
          </p>
          <p className="text-gray-700 leading-relaxed">
            Whether you're looking for weekend work at a local cafe, after-school tutoring, or online
            content creation, Jobly connects you with real opportunities from real businesses in your area.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4">
              <Target className="w-6 h-6 text-blue-600" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-3">For Teens</h3>
            <p className="text-gray-600">
              Find jobs that work around school, sports, and your life. Build real-world experience
              and earn money doing work you actually enjoy.
            </p>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mb-4">
              <Sparkles className="w-6 h-6 text-green-600" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-3">For Employers</h3>
            <p className="text-gray-600">
              Connect with motivated, tech-savvy young workers in your area. Post jobs for free
              and boost your listings to reach more candidates.
            </p>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center mb-4">
              <Shield className="w-6 h-6 text-orange-600" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-3">Safe & Secure</h3>
            <p className="text-gray-600">
              All job listings are moderated and approved before going live. We're committed to
              creating a safe space for teens to find legitimate work opportunities.
            </p>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mb-4">
              <Heart className="w-6 h-6 text-purple-600" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-3">Community First</h3>
            <p className="text-gray-600">
              We're building a community that supports young people taking their first steps into
              the workforce with confidence and support.
            </p>
          </div>
        </div>

        <div className="bg-blue-600 rounded-2xl p-8 sm:p-12 text-white text-center">
          <h2 className="text-3xl font-bold mb-4">How It Works</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-8">
            <div>
              <div className="w-12 h-12 bg-white bg-opacity-20 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl font-bold">
                1
              </div>
              <h3 className="font-bold text-lg mb-2">Browse Jobs</h3>
              <p className="text-blue-100 text-sm">
                Search by location or job type to find opportunities near you
              </p>
            </div>
            <div>
              <div className="w-12 h-12 bg-white bg-opacity-20 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl font-bold">
                2
              </div>
              <h3 className="font-bold text-lg mb-2">Apply Direct</h3>
              <p className="text-blue-100 text-sm">
                Contact employers directly via email or their application portal
              </p>
            </div>
            <div>
              <div className="w-12 h-12 bg-white bg-opacity-20 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl font-bold">
                3
              </div>
              <h3 className="font-bold text-lg mb-2">Start Working</h3>
              <p className="text-blue-100 text-sm">
                Land your first job and start building experience and earning money
              </p>
            </div>
          </div>
        </div>

        <div className="mt-12 bg-gray-50 rounded-xl p-8 text-center">
          <h3 className="text-xl font-bold text-gray-900 mb-3">Questions?</h3>
          <p className="text-gray-600">
            We're here to help. Reach out to us at{' '}
            <a href="mailto:hello@jobly.com.au" className="text-blue-600 hover:text-blue-700 font-medium">
              hello@jobly.com.au
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
