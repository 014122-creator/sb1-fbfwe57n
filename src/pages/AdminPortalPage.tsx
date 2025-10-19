import { useEffect, useState } from 'react';
import {
  BarChart3, Users, Briefcase, DollarSign, TrendingUp,
  Settings, Shield, AlertCircle, CheckCircle, XCircle,
  Calendar, Download, Eye, Edit, Trash2
} from 'lucide-react';
import { supabase, Job, Employer, TeenProfile, Transaction, SiteAnalytics } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

type AdminPortalPageProps = {
  onNavigate: (page: string) => void;
};

export default function AdminPortalPage({ onNavigate }: AdminPortalPageProps) {
  const { user, userType, isAdmin, loading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'jobs' | 'revenue' | 'settings'>('overview');
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalEmployers: 0,
    totalJobs: 0,
    totalApplications: 0,
    totalRevenue: 0,
    activeJobs: 0,
    activeUsers: 0
  });
  const [recentTransactions, setRecentTransactions] = useState<Transaction[]>([]);
  const [analytics, setAnalytics] = useState<SiteAnalytics[]>([]);
  const [allJobs, setAllJobs] = useState<Job[]>([]);
  const [allEmployers, setAllEmployers] = useState<Employer[]>([]);
  const [allTeens, setAllTeens] = useState<TeenProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [launchSettings, setLaunchSettings] = useState<any>(null);

  useEffect(() => {
    if (!authLoading && !isAdmin && userType !== 'admin') {
      onNavigate('home');
      return;
    }
    if (isAdmin || userType === 'admin') {
      loadAdminData();
    }
  }, [authLoading, isAdmin, userType]);

  async function loadAdminData() {
    const [
      { data: teens },
      { data: employers },
      { data: jobs },
      { data: applications },
      { data: transactions },
      { data: analyticsData },
      { data: config },
      { data: authUsersData }
    ] = await Promise.all([
      supabase.from('teen_profiles').select('*'),
      supabase.from('employers').select('*'),
      supabase.from('jobs').select('*'),
      supabase.from('applications').select('*'),
      supabase.from('transactions').select('*').order('created_at', { ascending: false }).limit(50),
      supabase.from('site_analytics').select('*').order('date', { ascending: false }).limit(30),
      supabase.from('system_config').select('*').eq('key', 'launch_settings').single(),
      supabase.rpc('get_auth_users_count')
    ]);

    if (teens) setAllTeens(teens);
    if (employers) setAllEmployers(employers);
    if (jobs) setAllJobs(jobs);
    if (transactions) setRecentTransactions(transactions);
    if (analyticsData) setAnalytics(analyticsData);
    if (config) setLaunchSettings(config.value);

    const totalRevenue = transactions?.reduce((sum, t) =>
      t.status === 'completed' ? sum + Number(t.amount) : sum, 0) || 0;

    const now = new Date();
    const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000);

    const recentTeens = teens?.filter(t =>
      t.created_at && new Date(t.created_at) > fiveMinutesAgo
    ).length || 0;

    const recentEmployers = employers?.filter(e =>
      e.created_at && new Date(e.created_at) > fiveMinutesAgo
    ).length || 0;

    const totalListings = jobs?.reduce((sum, job) => sum + (job.positions_available || 1), 0) || 0;
    const activeListings = jobs?.filter(j => j.is_approved).reduce((sum, job) => sum + (job.positions_available || 1), 0) || 0;

    const totalUsers = authUsersData || (teens?.length || 0) + (employers?.length || 0);

    setStats({
      totalUsers,
      totalEmployers: employers?.length || 0,
      totalJobs: totalListings,
      totalApplications: applications?.length || 0,
      totalRevenue,
      activeJobs: activeListings,
      activeUsers: recentTeens + recentEmployers
    });

    setLoading(false);
  }

  async function toggleJobApproval(jobId: string, currentStatus: boolean) {
    await supabase
      .from('jobs')
      .update({ is_approved: !currentStatus })
      .eq('id', jobId);
    loadAdminData();
  }

  async function deleteJob(jobId: string) {
    if (confirm('Are you sure you want to delete this job?')) {
      await supabase.from('jobs').delete().eq('id', jobId);
      loadAdminData();
    }
  }

  async function updateLaunchSettings(newSettings: any) {
    await supabase
      .from('system_config')
      .update({ value: newSettings })
      .eq('key', 'launch_settings');
    setLaunchSettings(newSettings);
  }

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading admin panel...</p>
        </div>
      </div>
    );
  }

  if (!isAdmin && userType !== 'admin') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-16 h-16 text-red-600 mx-auto mb-4" />
          <div className="text-xl text-gray-900 font-bold mb-2">Access Denied</div>
          <div className="text-gray-600 mb-6">You don't have permission to access this page.</div>
          <button
            onClick={() => onNavigate('home')}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-blue-700"
          >
            Go Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 text-white py-8 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center gap-3 mb-2">
            <Shield className="w-8 h-8" />
            <h1 className="text-3xl font-bold">Admin Portal</h1>
          </div>
          <p className="text-blue-100">Platform management and analytics</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="bg-white rounded-xl shadow-sm mb-8">
          <div className="border-b border-gray-200 px-6">
            <nav className="flex gap-8">
              {[
                { id: 'overview', label: 'Overview', icon: BarChart3 },
                { id: 'users', label: 'Users', icon: Users },
                { id: 'jobs', label: 'Jobs', icon: Briefcase },
                { id: 'revenue', label: 'Revenue', icon: DollarSign },
                { id: 'settings', label: 'Settings', icon: Settings }
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center gap-2 py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                    activeTab === tab.id
                      ? 'border-blue-600 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <tab.icon className="w-4 h-4" />
                  {tab.label}
                </button>
              ))}
            </nav>
          </div>

          <div className="p-6">
            {activeTab === 'overview' && (
              <OverviewTab
                stats={stats}
                analytics={analytics}
                recentTransactions={recentTransactions}
                launchSettings={launchSettings}
              />
            )}

            {activeTab === 'users' && (
              <UsersTab
                teens={allTeens}
                employers={allEmployers}
                onRefresh={loadAdminData}
              />
            )}

            {activeTab === 'jobs' && (
              <JobsTab
                jobs={allJobs}
                onToggleApproval={toggleJobApproval}
                onDelete={deleteJob}
              />
            )}

            {activeTab === 'revenue' && (
              <RevenueTab
                transactions={recentTransactions}
                totalRevenue={stats.totalRevenue}
                employers={allEmployers}
              />
            )}

            {activeTab === 'settings' && (
              <SettingsTab
                launchSettings={launchSettings}
                onUpdateSettings={updateLaunchSettings}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function OverviewTab({ stats, analytics, recentTransactions, launchSettings }: any) {
  const launchDate = launchSettings?.launch_date ? new Date(launchSettings.launch_date) : new Date();
  const freeMonths = launchSettings?.free_months || 6;
  const freeEndDate = new Date(launchDate);
  freeEndDate.setMonth(freeEndDate.getMonth() + freeMonths);
  const daysRemaining = Math.max(0, Math.ceil((freeEndDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard icon={Users} label="Total Accounts" value={stats.totalUsers} color="blue" />
        <StatCard icon={Users} label="New Users (5 min)" value={stats.activeUsers} color="green" trend="up" />
        <StatCard icon={Briefcase} label="Active Jobs" value={stats.activeJobs} color="purple" />
        <StatCard icon={DollarSign} label="Revenue" value={`$${stats.totalRevenue.toFixed(2)}`} color="orange" />
      </div>

      <div className="bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200 rounded-xl p-6">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">Launch Window Status</h3>
            <p className="text-gray-600 mb-4">
              Free posting period: {daysRemaining} days remaining
            </p>
            <div className="w-64 bg-white bg-opacity-50 rounded-full h-3">
              <div
                className="bg-blue-600 h-3 rounded-full transition-all"
                style={{ width: `${Math.max(0, 100 - (daysRemaining / (freeMonths * 30)) * 100)}%` }}
              />
            </div>
          </div>
          <Calendar className="w-12 h-12 text-blue-600" />
        </div>
      </div>

      {analytics.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-xl p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Last 7 Days Activity</h3>
          <div className="space-y-3">
            {analytics.slice(0, 7).map((day, idx) => (
              <div key={idx} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                <span className="text-sm text-gray-600">
                  {new Date(day.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </span>
                <div className="flex gap-6 text-sm">
                  <span className="text-gray-600">{day.new_users} users</span>
                  <span className="text-gray-600">{day.new_jobs} jobs</span>
                  <span className="text-green-600 font-medium">${Number(day.revenue).toFixed(2)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {recentTransactions.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-xl p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Recent Transactions</h3>
          <div className="space-y-3">
            {recentTransactions.slice(0, 5).map((txn: Transaction) => (
              <div key={txn.id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                <div>
                  <p className="font-medium text-gray-900">
                    {txn.type === 'boost' ? `${txn.quantity}x Job Boost` : `${txn.quantity} Post Credits`}
                  </p>
                  <p className="text-sm text-gray-500">
                    {new Date(txn.created_at).toLocaleDateString()}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-gray-900">${Number(txn.amount).toFixed(2)}</p>
                  <span className={`text-xs px-2 py-1 rounded-full ${
                    txn.status === 'completed' ? 'bg-green-100 text-green-700' :
                    txn.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                    'bg-red-100 text-red-700'
                  }`}>
                    {txn.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, color }: any) {
  const colors = {
    blue: 'bg-blue-100 text-blue-600',
    green: 'bg-green-100 text-green-600',
    purple: 'bg-purple-100 text-purple-600',
    orange: 'bg-orange-100 text-orange-600'
  };

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-6">
      <div className="flex items-center justify-between mb-4">
        <div className={`w-12 h-12 ${colors[color]} rounded-xl flex items-center justify-center`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
      <p className="text-3xl font-bold text-gray-900 mb-1">{value}</p>
      <p className="text-sm text-gray-600">{label}</p>
    </div>
  );
}

function UsersTab({ teens, employers, onRefresh }: any) {
  const [view, setView] = useState<'teens' | 'employers'>('teens');
  const [banningUser, setBanningUser] = useState<any>(null);
  const [banReason, setBanReason] = useState('');

  async function handleBanToggle(userId: string, userType: 'teen' | 'employer', currentlyBanned: boolean) {
    if (currentlyBanned) {
      if (confirm('Are you sure you want to unban this user?')) {
        const table = userType === 'teen' ? 'teen_profiles' : 'employers';
        await supabase
          .from(table)
          .update({ is_banned: false, banned_at: null, ban_reason: null })
          .eq('id', userId);
        onRefresh();
      }
    } else {
      setBanningUser({ id: userId, type: userType });
    }
  }

  async function confirmBan() {
    if (!banningUser || !banReason.trim()) {
      alert('Please provide a reason for banning this user.');
      return;
    }

    const table = banningUser.type === 'teen' ? 'teen_profiles' : 'employers';
    await supabase
      .from(table)
      .update({
        is_banned: true,
        banned_at: new Date().toISOString(),
        ban_reason: banReason
      })
      .eq('id', banningUser.id);

    setBanningUser(null);
    setBanReason('');
    onRefresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex gap-4">
        <button
          onClick={() => setView('teens')}
          className={`px-6 py-2 rounded-lg font-medium transition-colors ${
            view === 'teens' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700'
          }`}
        >
          Teens ({teens.length})
        </button>
        <button
          onClick={() => setView('employers')}
          className={`px-6 py-2 rounded-lg font-medium transition-colors ${
            view === 'employers' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700'
          }`}
        >
          Employers ({employers.length})
        </button>
      </div>

      {view === 'teens' ? (
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-6 py-3 text-sm font-semibold text-gray-700">Name</th>
                <th className="text-left px-6 py-3 text-sm font-semibold text-gray-700">Location</th>
                <th className="text-left px-6 py-3 text-sm font-semibold text-gray-700">Level</th>
                <th className="text-left px-6 py-3 text-sm font-semibold text-gray-700">Status</th>
                <th className="text-left px-6 py-3 text-sm font-semibold text-gray-700">Joined</th>
                <th className="text-left px-6 py-3 text-sm font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              {teens.map((teen: TeenProfile) => (
                <tr key={teen.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="px-6 py-4 font-medium text-gray-900">{teen.full_name}</td>
                  <td className="px-6 py-4 text-gray-600">{teen.location || 'Not set'}</td>
                  <td className="px-6 py-4">
                    <span className="bg-purple-100 text-purple-700 px-2 py-1 rounded-full text-sm font-medium">
                      Level {teen.level}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    {teen.is_banned ? (
                      <span className="bg-red-100 text-red-700 px-2 py-1 rounded-full text-xs font-medium">
                        Banned
                      </span>
                    ) : (
                      <span className="bg-green-100 text-green-700 px-2 py-1 rounded-full text-xs font-medium">
                        Active
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-gray-600">
                    {new Date(teen.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4">
                    <button
                      onClick={() => handleBanToggle(teen.id, 'teen', teen.is_banned)}
                      className={`px-3 py-1 rounded-lg text-sm font-medium ${
                        teen.is_banned
                          ? 'bg-green-100 text-green-700 hover:bg-green-200'
                          : 'bg-red-100 text-red-700 hover:bg-red-200'
                      }`}
                    >
                      {teen.is_banned ? 'Unban' : 'Ban'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-6 py-3 text-sm font-semibold text-gray-700">Company</th>
                <th className="text-left px-6 py-3 text-sm font-semibold text-gray-700">Email</th>
                <th className="text-left px-6 py-3 text-sm font-semibold text-gray-700">Posts Used</th>
                <th className="text-left px-6 py-3 text-sm font-semibold text-gray-700">Total Spend</th>
                <th className="text-left px-6 py-3 text-sm font-semibold text-gray-700">Status</th>
                <th className="text-left px-6 py-3 text-sm font-semibold text-gray-700">Joined</th>
                <th className="text-left px-6 py-3 text-sm font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              {employers.map((emp: Employer) => (
                <tr key={emp.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="px-6 py-4 font-medium text-gray-900">{emp.company_name}</td>
                  <td className="px-6 py-4 text-gray-600">{emp.email}</td>
                  <td className="px-6 py-4 text-gray-600">{emp.posts_used}</td>
                  <td className="px-6 py-4 text-green-600 font-medium">${emp.total_spend?.toFixed(2) || '0.00'}</td>
                  <td className="px-6 py-4">
                    {emp.is_banned ? (
                      <span className="bg-red-100 text-red-700 px-2 py-1 rounded-full text-xs font-medium">
                        Banned
                      </span>
                    ) : (
                      <span className="bg-green-100 text-green-700 px-2 py-1 rounded-full text-xs font-medium">
                        Active
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-gray-600">
                    {new Date(emp.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4">
                    <button
                      onClick={() => handleBanToggle(emp.id, 'employer', emp.is_banned)}
                      className={`px-3 py-1 rounded-lg text-sm font-medium ${
                        emp.is_banned
                          ? 'bg-green-100 text-green-700 hover:bg-green-200'
                          : 'bg-red-100 text-red-700 hover:bg-red-200'
                      }`}
                    >
                      {emp.is_banned ? 'Unban' : 'Ban'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {banningUser && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Ban User</h3>
            <p className="text-gray-600 mb-4">
              Please provide a reason for banning this user. This will be recorded for administrative purposes.
            </p>
            <textarea
              value={banReason}
              onChange={(e) => setBanReason(e.target.value)}
              placeholder="Reason for ban (e.g., spam, inappropriate content, etc.)"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-600 mb-4"
              rows={4}
            />
            <div className="flex gap-3">
              <button
                onClick={confirmBan}
                className="flex-1 bg-red-600 text-white py-2 rounded-lg font-semibold hover:bg-red-700"
              >
                Confirm Ban
              </button>
              <button
                onClick={() => {
                  setBanningUser(null);
                  setBanReason('');
                }}
                className="px-6 py-2 border border-gray-300 rounded-lg font-semibold text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function JobsTab({ jobs, onToggleApproval, onDelete }: any) {
  return (
    <div className="space-y-4">
      {jobs.map((job: Job) => (
        <div key={job.id} className="bg-white border border-gray-200 rounded-xl p-6">
          <div className="flex items-start justify-between mb-4">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h3 className="text-lg font-bold text-gray-900">{job.title}</h3>
                {job.is_boosted && (
                  <span className="bg-yellow-100 text-yellow-700 px-2 py-1 rounded-full text-xs font-bold">
                    BOOSTED
                  </span>
                )}
                <span className={`px-2 py-1 rounded-full text-xs font-bold ${
                  job.is_approved
                    ? 'bg-green-100 text-green-700'
                    : 'bg-red-100 text-red-700'
                }`}>
                  {job.is_approved ? 'Approved' : 'Pending'}
                </span>
              </div>
              <p className="text-gray-600 mb-2">{job.company_name} • {job.location}</p>
              <p className="text-sm text-gray-500">
                {job.view_count} views • {job.application_count} applications
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => onToggleApproval(job.id, job.is_approved)}
                className={`p-2 rounded-lg ${
                  job.is_approved
                    ? 'bg-red-100 text-red-600 hover:bg-red-200'
                    : 'bg-green-100 text-green-600 hover:bg-green-200'
                }`}
                title={job.is_approved ? 'Disapprove' : 'Approve'}
              >
                {job.is_approved ? <XCircle className="w-5 h-5" /> : <CheckCircle className="w-5 h-5" />}
              </button>
              <button
                onClick={() => onDelete(job.id)}
                className="p-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200"
                title="Delete"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            </div>
          </div>
          <p className="text-gray-700 text-sm line-clamp-2">{job.description}</p>
        </div>
      ))}
    </div>
  );
}

function RevenueTab({ transactions, totalRevenue, employers }: any) {
  const topSpenders = employers
    .sort((a: Employer, b: Employer) => b.total_spend - a.total_spend)
    .slice(0, 10);

  const revenueByType = transactions.reduce((acc: any, txn: Transaction) => {
    if (txn.status === 'completed') {
      acc[txn.type] = (acc[txn.type] || 0) + Number(txn.amount);
    }
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-br from-green-50 to-green-100 border border-green-200 rounded-xl p-6">
          <DollarSign className="w-10 h-10 text-green-600 mb-3" />
          <p className="text-3xl font-bold text-gray-900 mb-1">${totalRevenue.toFixed(2)}</p>
          <p className="text-sm text-gray-600">Total Revenue</p>
        </div>
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 rounded-xl p-6">
          <TrendingUp className="w-10 h-10 text-blue-600 mb-3" />
          <p className="text-3xl font-bold text-gray-900 mb-1">${(revenueByType.boost || 0).toFixed(2)}</p>
          <p className="text-sm text-gray-600">From Boosts</p>
        </div>
        <div className="bg-gradient-to-br from-purple-50 to-purple-100 border border-purple-200 rounded-xl p-6">
          <Briefcase className="w-10 h-10 text-purple-600 mb-3" />
          <p className="text-3xl font-bold text-gray-900 mb-1">${(revenueByType.post_credit || 0).toFixed(2)}</p>
          <p className="text-sm text-gray-600">From Post Credits</p>
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-4">Top Spenders</h3>
        <div className="space-y-3">
          {topSpenders.map((emp: Employer, idx: number) => (
            <div key={emp.id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
              <div className="flex items-center gap-3">
                <span className="w-8 h-8 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center font-bold">
                  #{idx + 1}
                </span>
                <span className="font-medium text-gray-900">{emp.company_name}</span>
              </div>
              <span className="text-lg font-bold text-green-600">${emp.total_spend.toFixed(2)}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-gray-900">All Transactions</h3>
          <button className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700">
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-4 py-3 text-sm font-semibold text-gray-700">Date</th>
                <th className="text-left px-4 py-3 text-sm font-semibold text-gray-700">Type</th>
                <th className="text-left px-4 py-3 text-sm font-semibold text-gray-700">Quantity</th>
                <th className="text-left px-4 py-3 text-sm font-semibold text-gray-700">Amount</th>
                <th className="text-left px-4 py-3 text-sm font-semibold text-gray-700">Status</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((txn: Transaction) => (
                <tr key={txn.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm text-gray-600">
                    {new Date(txn.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3 text-sm font-medium text-gray-900">
                    {txn.type === 'boost' ? 'Job Boost' : 'Post Credit'}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600">{txn.quantity}</td>
                  <td className="px-4 py-3 text-sm font-bold text-gray-900">${Number(txn.amount).toFixed(2)}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-bold ${
                      txn.status === 'completed' ? 'bg-green-100 text-green-700' :
                      txn.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                      txn.status === 'failed' ? 'bg-red-100 text-red-700' :
                      'bg-gray-100 text-gray-700'
                    }`}>
                      {txn.status.toUpperCase()}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function SettingsTab({ launchSettings, onUpdateSettings }: any) {
  const [editing, setEditing] = useState(false);
  const [freeMonths, setFreeMonths] = useState(launchSettings?.free_months || 6);
  const [launchDate, setLaunchDate] = useState(
    launchSettings?.launch_date ? new Date(launchSettings.launch_date).toISOString().split('T')[0] : ''
  );

  const handleSave = () => {
    onUpdateSettings({
      launch_date: new Date(launchDate).toISOString(),
      free_months: freeMonths
    });
    setEditing(false);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-gray-200 rounded-xl p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-bold text-gray-900">Launch Window Settings</h3>
          {!editing && (
            <button
              onClick={() => setEditing(true)}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700"
            >
              <Edit className="w-4 h-4" />
              Edit
            </button>
          )}
        </div>

        {editing ? (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Launch Date
              </label>
              <input
                type="date"
                value={launchDate}
                onChange={(e) => setLaunchDate(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Free Period (months)
              </label>
              <input
                type="number"
                value={freeMonths}
                onChange={(e) => setFreeMonths(parseInt(e.target.value))}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="flex gap-3 pt-4">
              <button
                onClick={handleSave}
                className="flex-1 bg-blue-600 text-white py-2 rounded-lg font-semibold hover:bg-blue-700"
              >
                Save Changes
              </button>
              <button
                onClick={() => setEditing(false)}
                className="px-6 py-2 border border-gray-300 rounded-lg font-semibold text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex justify-between py-2">
              <span className="text-gray-600">Launch Date:</span>
              <span className="font-medium text-gray-900">
                {new Date(launchSettings?.launch_date).toLocaleDateString()}
              </span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-gray-600">Free Period Duration:</span>
              <span className="font-medium text-gray-900">{launchSettings?.free_months} months</span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-gray-600">Free Posts During Period:</span>
              <span className="font-medium text-green-600">Unlimited</span>
            </div>
          </div>
        )}
      </div>

      <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-6">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-6 h-6 text-yellow-600 flex-shrink-0 mt-1" />
          <div>
            <h4 className="font-bold text-yellow-900 mb-1">Important Note</h4>
            <p className="text-sm text-yellow-800">
              During the free period, employers can post unlimited jobs. After the free period ends,
              they must purchase credits. Each job position requires 1 credit (e.g., 5 positions = 5 credits).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
