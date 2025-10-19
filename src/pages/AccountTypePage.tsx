import { Briefcase, User, ArrowRight } from 'lucide-react';

type AccountTypePageProps = {
  onSelectType: (type: 'teen' | 'employer') => void;
  onNavigate: (page: string) => void;
};

export default function AccountTypePage({ onSelectType, onNavigate }: AccountTypePageProps) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white py-12 px-4">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 text-3xl font-bold text-blue-600 mb-4">
            <Briefcase className="w-8 h-8" />
            <span>jobly</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-3">
            Welcome to Jobly
          </h1>
          <p className="text-lg text-gray-600">
            Choose your account type to get started
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
          <button
            onClick={() => onSelectType('teen')}
            className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-xl transition-all border-2 border-transparent hover:border-blue-500 text-left group"
          >
            <div className="w-16 h-16 bg-blue-100 rounded-xl flex items-center justify-center mb-6 group-hover:bg-blue-600 transition-colors">
              <User className="w-8 h-8 text-blue-600 group-hover:text-white transition-colors" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-3">I'm a Teen</h2>
            <p className="text-gray-600 mb-6 leading-relaxed">
              Find casual, part-time, and online jobs perfect for students. Build your profile,
              get AI recommendations, and start your career journey.
            </p>
            <div className="flex items-center gap-2 text-blue-600 font-semibold group-hover:gap-3 transition-all">
              <span>Get Started</span>
              <ArrowRight className="w-5 h-5" />
            </div>
            <div className="mt-6 pt-6 border-t border-gray-100">
              <p className="text-sm text-gray-500 font-medium mb-2">Features:</p>
              <ul className="space-y-1 text-sm text-gray-600">
                <li>✓ AI-powered job matching</li>
                <li>✓ Quick Apply with auto-fill</li>
                <li>✓ Earn points and badges</li>
                <li>✓ Save and track applications</li>
              </ul>
            </div>
          </button>

          <button
            onClick={() => onSelectType('employer')}
            className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-xl transition-all border-2 border-transparent hover:border-green-500 text-left group"
          >
            <div className="w-16 h-16 bg-green-100 rounded-xl flex items-center justify-center mb-6 group-hover:bg-green-600 transition-colors">
              <Briefcase className="w-8 h-8 text-green-600 group-hover:text-white transition-colors" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-3">I'm an Employer</h2>
            <p className="text-gray-600 mb-6 leading-relaxed">
              Connect with motivated teens in your area. Post jobs, manage applications,
              and boost your listings to reach more candidates.
            </p>
            <div className="flex items-center gap-2 text-green-600 font-semibold group-hover:gap-3 transition-all">
              <span>Get Started</span>
              <ArrowRight className="w-5 h-5" />
            </div>
            <div className="mt-6 pt-6 border-t border-gray-100">
              <p className="text-sm text-gray-500 font-medium mb-2">Features:</p>
              <ul className="space-y-1 text-sm text-gray-600">
                <li>✓ 6 months free posting period</li>
                <li>✓ Boost listings for visibility</li>
                <li>✓ Track applications and views</li>
                <li>✓ Analytics dashboard</li>
              </ul>
            </div>
          </button>
        </div>

        <div className="text-center mt-8 space-y-4">
          <button
            onClick={() => onNavigate('home')}
            className="text-gray-600 hover:text-gray-900 font-medium"
          >
            ← Back to Home
          </button>
          <div className="pt-4 border-t border-gray-200">
            <button
              onClick={() => onNavigate('admin-signin')}
              className="text-sm text-gray-500 hover:text-blue-600 font-medium"
            >
              Admin Sign In →
            </button>
          </div>
        </div>

        <div className="mt-12 bg-blue-50 border border-blue-200 rounded-xl p-6 max-w-2xl mx-auto">
          <p className="text-sm text-blue-900 text-center">
            <strong>Special Launch Offer:</strong> Employers joining now get 6 months of free job
            posting and boosting! Teens can always browse and apply for free.
          </p>
        </div>
      </div>
    </div>
  );
}
