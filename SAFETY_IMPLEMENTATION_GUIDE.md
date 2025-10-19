# Jobly Safety & Verification System - Implementation Guide

## ✅ PHASE 1: COMPLETED (Database & Core Infrastructure)

### What's Done:
- ✅ Full database schema created with RLS
- ✅ Safety utilities library (`src/lib/safety.ts`)
- ✅ Type definitions for all new tables
- ✅ Content moderation keywords system
- ✅ ABN validation function
- ✅ Address parsing utilities

### Tables Created:
- `employer_verification` - ABN and business verification
- `job_moderation` - Content moderation for jobs
- `job_reports` - User reports on jobs/employers
- `blocked_employers` - Teen blocking feature
- `admin_audit_log` - Admin action tracking
- `parent_contacts` - Parent/guardian contacts

---

## 🚧 PHASE 2: ABN VERIFICATION & ADDRESS VALIDATION

### Step 1: Update Employer Sign Up Form
**File:** `src/pages/AuthPage.tsx`

Add fields to employer signup:
```typescript
const [abnNumber, setAbnNumber] = useState('');
const [businessAddress, setBusinessAddress] = useState('');

// In the form, after company name:
<div>
  <label className="block text-sm font-semibold text-gray-700 mb-2">
    ABN (Australian Business Number) *
  </label>
  <input
    type="text"
    value={abnNumber}
    onChange={(e) => setAbnNumber(e.target.value)}
    placeholder="12 345 678 901"
    required
  />
</div>

<div>
  <label className="block text-sm font-semibold text-gray-700 mb-2">
    Business Address *
  </label>
  <input
    type="text"
    value={businessAddress}
    onChange={(e) => setBusinessAddress(e.target.value)}
    placeholder="123 Main St, Sydney NSW 2000"
    required
  />
</div>
```

### Step 2: Validate ABN on Sign Up
```typescript
import { validateABN, parseAustralianAddress } from '../lib/safety';

async function handleEmployerSignUp() {
  // Validate ABN
  if (!validateABN(abnNumber)) {
    setError('Invalid ABN. Please check and try again.');
    return;
  }

  // Parse address
  const addressResult = parseAustralianAddress(businessAddress);
  if (!addressResult) {
    setError('Invalid Australian address format.');
    return;
  }

  // Sign up employer
  const { error } = await signUpEmployer(email, password, companyName, phone);
  if (error) throw error;

  // Create verification record
  await supabase
    .from('employer_verification')
    .insert({
      employer_id: authData.user.id,
      abn_number: abnNumber,
      abn_status: 'pending',
      business_name: companyName,
      business_address: businessAddress,
      ...addressResult
    });
}
```

### Step 3: ABR API Integration (Optional)
For real ABN verification, integrate with ABR API:
```typescript
async function verifyABNWithABR(abn: string) {
  const GUID = 'your-abr-guid';
  const response = await fetch(
    `https://abr.business.gov.au/json/AbnDetails.aspx?abn=${abn}&guid=${GUID}`
  );
  const data = await response.json();
  return {
    valid: data.Abn !== '0',
    businessName: data.EntityName,
    status: data.AbnStatus
  };
}
```

---

## 🚧 PHASE 3: CONTENT MODERATION

### Step 1: Moderate Jobs on Creation
**File:** `src/pages/DashboardPage.tsx`

In the `JobForm` component, add moderation:
```typescript
import { moderateJobContent } from '../lib/safety';

async function handleJobSubmit(e: React.FormEvent) {
  e.preventDefault();

  // Moderate content
  const moderation = moderateJobContent(formData.title, formData.description);

  // If high risk, block posting
  if (moderation.shouldBlock) {
    setError('Your job posting contains content that requires review. Please contact support.');
    return;
  }

  // Save job
  const { data: jobData, error: jobError } = await supabase
    .from('jobs')
    .insert({
      ...formData,
      moderation_status: moderation.flagged ? 'review' : 'approved',
      flagged_content: moderation.flagged,
      admin_approved: !moderation.flagged
    })
    .select()
    .single();

  // If flagged, create moderation record
  if (moderation.flagged) {
    await supabase
      .from('job_moderation')
      .insert({
        job_id: jobData.id,
        flagged: true,
        risk_level: moderation.riskLevel,
        flagged_keywords: moderation.flaggedKeywords,
        reason: moderation.reason,
        review_status: 'pending'
      });
  }
}
```

### Step 2: Admin Moderation Queue
**File:** `src/pages/AdminPortalPage.tsx`

Add a "Moderation" tab:
```typescript
function ModerationTab() {
  const [flaggedJobs, setFlaggedJobs] = useState([]);

  useEffect(() => {
    loadFlaggedJobs();
  }, []);

  async function loadFlaggedJobs() {
    const { data } = await supabase
      .from('job_moderation')
      .select(`
        *,
        jobs (*)
      `)
      .eq('review_status', 'pending')
      .order('created_at', { ascending: false });

    setFlaggedJobs(data || []);
  }

  async function approveJob(jobId: string, moderationId: string) {
    // Update job
    await supabase
      .from('jobs')
      .update({
        is_approved: true,
        admin_approved: true,
        moderation_status: 'approved'
      })
      .eq('id', jobId);

    // Update moderation record
    await supabase
      .from('job_moderation')
      .update({
        review_status: 'approved',
        reviewed_by: user.id,
        reviewed_at: new Date().toISOString()
      })
      .eq('id', moderationId);

    loadFlaggedJobs();
  }

  async function rejectJob(jobId: string, moderationId: string) {
    // Delete job or mark as rejected
    await supabase
      .from('jobs')
      .update({ is_approved: false })
      .eq('id', jobId);

    // Update moderation
    await supabase
      .from('job_moderation')
      .update({
        review_status: 'rejected',
        reviewed_by: user.id,
        reviewed_at: new Date().toISOString()
      })
      .eq('id', moderationId);

    loadFlaggedJobs();
  }

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">Content Moderation Queue</h2>
      {flaggedJobs.map(mod => (
        <div key={mod.id} className="bg-white border border-red-200 rounded-xl p-6">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h3 className="text-lg font-bold text-gray-900">{mod.jobs.title}</h3>
              <p className="text-gray-600 mt-2">{mod.jobs.description}</p>
              <div className="mt-4">
                <span className={`px-3 py-1 rounded-full text-sm font-bold ${
                  mod.risk_level === 'high' ? 'bg-red-100 text-red-700' :
                  mod.risk_level === 'medium' ? 'bg-orange-100 text-orange-700' :
                  'bg-yellow-100 text-yellow-700'
                }`}>
                  {mod.risk_level?.toUpperCase()} RISK
                </span>
                <div className="mt-2">
                  <strong>Flagged Keywords:</strong> {mod.flagged_keywords.join(', ')}
                </div>
                <div className="mt-2">
                  <strong>Reason:</strong> {mod.reason}
                </div>
              </div>
            </div>
            <div className="flex flex-col gap-2 ml-4">
              <button
                onClick={() => approveJob(mod.job_id, mod.id)}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
              >
                Approve
              </button>
              <button
                onClick={() => rejectJob(mod.job_id, mod.id)}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                Reject
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
```

---

## 🚧 PHASE 4: REPORT SYSTEM

### Step 1: Add Report Button to Job Cards
**File:** `src/components/JobCard.tsx`

Add a report button:
```typescript
import { Flag } from 'lucide-react';

<button
  onClick={() => setShowReportModal(true)}
  className="p-2 text-gray-600 hover:text-red-600"
  title="Report Job"
>
  <Flag className="w-5 h-5" />
</button>
```

### Step 2: Create Report Modal Component
**File:** `src/components/ReportModal.tsx`

```typescript
import { useState } from 'react';
import { X } from 'lucide-react';
import { supabase, Job } from '../lib/supabase';
import { REPORT_REASONS, ReportReason } from '../lib/safety';
import { useAuth } from '../contexts/AuthContext';

type ReportModalProps = {
  job: Job;
  onClose: () => void;
};

export default function ReportModal({ job, onClose }: ReportModalProps) {
  const { user, userType } = useAuth();
  const [reason, setReason] = useState<ReportReason>('Fake Business');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;

    setSubmitting(true);

    try {
      await supabase
        .from('job_reports')
        .insert({
          job_id: job.id,
          reporter_id: user.id,
          reporter_type: userType,
          report_reason: reason,
          report_details: details,
          status: 'pending'
        });

      alert('Report submitted successfully. Our team will review it shortly.');
      onClose();
    } catch (error) {
      alert('Failed to submit report. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl p-6 max-w-md w-full">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-bold text-gray-900">Report Job</h3>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded">
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Reason for Report *
            </label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value as ReportReason)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg"
              required
            >
              {REPORT_REASONS.map(r => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Additional Details (Optional)
            </label>
            <textarea
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              rows={4}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg"
              placeholder="Provide any additional information..."
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-red-600 text-white py-3 rounded-lg font-semibold hover:bg-red-700 disabled:opacity-50"
          >
            {submitting ? 'Submitting...' : 'Submit Report'}
          </button>
        </form>
      </div>
    </div>
  );
}
```

### Step 3: Add Reports Tab to Admin Portal
```typescript
function ReportsTab() {
  const [reports, setReports] = useState([]);

  useEffect(() => {
    loadReports();
  }, []);

  async function loadReports() {
    const { data } = await supabase
      .from('job_reports')
      .select(`
        *,
        jobs (title, company_name),
        teen_profiles (full_name),
        employers (company_name)
      `)
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    setReports(data || []);
  }

  async function handleReport(reportId: string, action: 'resolved' | 'dismissed') {
    await supabase
      .from('job_reports')
      .update({
        status: action,
        reviewed_by: user.id,
        reviewed_at: new Date().toISOString()
      })
      .eq('id', reportId);

    loadReports();
  }

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">User Reports</h2>
      {reports.map(report => (
        <div key={report.id} className="bg-white border border-gray-200 rounded-xl p-6">
          {/* Display report details and action buttons */}
        </div>
      ))}
    </div>
  );
}
```

---

## 🚧 PHASE 5: HIRING NOTIFICATION SYSTEM

### Step 1: Add Hire Button to Applications
**File:** `src/pages/DashboardPage.tsx`

In the ApplicationsModal:
```typescript
async function markAsHired(applicationId: string, teenId: string) {
  if (!confirm('Are you sure you want to mark this applicant as hired?')) {
    return;
  }

  // Update application
  await supabase
    .from('applications')
    .update({
      hire_status: 'hired',
      hired_at: new Date().toISOString(),
      hire_confirmed_by: user.id,
      employer_status: 'hired'
    })
    .eq('id', applicationId);

  // Create notification for teen
  await supabase
    .from('notifications')
    .insert({
      user_id: teenId,
      user_type: 'teen',
      type: 'hire',
      title: 'Congratulations! You've Been Hired!',
      message: `You've been hired by ${job.company_name} for ${job.title}!`,
      data: {
        job_id: job.id,
        job_title: job.title,
        company_name: job.company_name
      }
    });

  // TODO: Send email notification
  // TODO: Notify parent if applicable

  alert('Applicant marked as hired and notified!');
  onRefresh();
}

// In the UI:
<button
  onClick={() => markAsHired(application.id, application.teen_id)}
  className="px-3 py-1 bg-green-600 text-white rounded-lg hover:bg-green-700"
>
  Mark as Hired
</button>
```

---

## 🚧 PHASE 6: NOTIFICATION CENTER

### Step 1: Create Notification Bell Component
**File:** `src/components/NotificationBell.tsx`

```typescript
import { useState, useEffect } from 'react';
import { Bell } from 'lucide-react';
import { supabase, Notification } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

export default function NotificationBell() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showDropdown, setShowDropdown] = useState(false);

  useEffect(() => {
    if (user) {
      loadNotifications();
      subscribeToNotifications();
    }
  }, [user]);

  async function loadNotifications() {
    const { data } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(10);

    if (data) {
      setNotifications(data);
      setUnreadCount(data.filter(n => !n.read).length);
    }
  }

  function subscribeToNotifications() {
    const subscription = supabase
      .channel('notifications')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`
        },
        (payload) => {
          setNotifications(prev => [payload.new as Notification, ...prev]);
          setUnreadCount(prev => prev + 1);
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }

  async function markAsRead(notificationId: string) {
    await supabase
      .from('notifications')
      .update({ read: true })
      .eq('id', notificationId);

    setNotifications(prev =>
      prev.map(n => n.id === notificationId ? { ...n, read: true } : n)
    );
    setUnreadCount(prev => Math.max(0, prev - 1));
  }

  return (
    <div className="relative">
      <button
        onClick={() => setShowDropdown(!showDropdown)}
        className="relative p-2 hover:bg-gray-100 rounded-lg"
      >
        <Bell className="w-6 h-6 text-gray-700" />
        {unreadCount > 0 && (
          <span className="absolute top-0 right-0 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
            {unreadCount}
          </span>
        )}
      </button>

      {showDropdown && (
        <div className="absolute right-0 mt-2 w-80 bg-white border border-gray-200 rounded-xl shadow-lg z-50 max-h-96 overflow-y-auto">
          <div className="p-4 border-b border-gray-200">
            <h3 className="font-bold text-gray-900">Notifications</h3>
          </div>
          {notifications.length === 0 ? (
            <div className="p-4 text-center text-gray-500">
              No notifications
            </div>
          ) : (
            notifications.map(notification => (
              <div
                key={notification.id}
                onClick={() => markAsRead(notification.id)}
                className={`p-4 border-b border-gray-100 hover:bg-gray-50 cursor-pointer ${
                  !notification.read ? 'bg-blue-50' : ''
                }`}
              >
                <h4 className="font-semibold text-gray-900">{notification.title}</h4>
                <p className="text-sm text-gray-600 mt-1">{notification.message}</p>
                <p className="text-xs text-gray-500 mt-2">
                  {new Date(notification.created_at).toLocaleDateString()}
                </p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
```

### Step 2: Add to Header
**File:** `src/components/Header.tsx`

```typescript
import NotificationBell from './NotificationBell';

// In the header, before the user menu:
{user && <NotificationBell />}
```

---

## 🚧 PHASE 7: PARENT/GUARDIAN SYSTEM

### Step 1: Add Parent Contact Form
**File:** `src/pages/TeenDashboardPage.tsx`

Add settings section:
```typescript
const [parentEmail, setParentEmail] = useState('');
const [parentName, setParentName] = useState('');
const [relationship, setRelationship] = useState('Parent');

async function saveParentContact() {
  await supabase
    .from('parent_contacts')
    .upsert({
      teen_id: user.id,
      parent_email: parentEmail,
      parent_name: parentName,
      relationship,
      notify_on_application: true,
      notify_on_hire: true
    });

  alert('Parent contact saved successfully!');
}
```

### Step 2: Notify Parents on Application
When teen applies for a job:
```typescript
async function sendParentNotification(teenId: string, jobTitle: string, companyName: string) {
  const { data: parentContact } = await supabase
    .from('parent_contacts')
    .select('*')
    .eq('teen_id', teenId)
    .maybeSingle();

  if (parentContact && parentContact.notify_on_application) {
    // Send email to parent
    await supabase
      .from('email_notifications')
      .insert({
        recipient_email: parentContact.parent_email,
        type: 'parent_application_notice',
        subject: `Your teen applied for a job at ${companyName}`,
        body: `Your teen has applied for the position of ${jobTitle} at ${companyName}.`
      });
  }
}
```

---

## 🚧 PHASE 8: MAP SAFETY INDICATORS

### Update JobMap Component
**File:** `src/components/JobMap.tsx`

```typescript
// Create custom icons based on verification status
const getJobIcon = (job: Job, employer: Employer) => {
  if (employer.address_verified && employer.verification_status === 'verified') {
    return new L.Icon({
      iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
      iconSize: [25, 41],
      iconAnchor: [12, 41]
    });
  }

  // Grey for unverified
  return new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-grey.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41]
  });
};

// In the marker popup:
<Popup>
  <div>
    <h3 className="font-bold">{job.title}</h3>
    <p>{job.company_name}</p>
    {employer.address_verified && (
      <span className="text-green-600 text-sm flex items-center gap-1 mt-2">
        <CheckCircle className="w-4 h-4" />
        Verified Address
      </span>
    )}
  </div>
</Popup>
```

---

## 🚧 PHASE 9: LEGAL & COMPLIANCE PAGES

### Create Policy Pages
**Files:**
- `src/pages/TermsPage.tsx`
- `src/pages/PrivacyPage.tsx`
- `src/pages/SafetyPage.tsx`

Add standard legal content and link from footer.

---

## 🚧 PHASE 10: TESTING CHECKLIST

- [ ] Test ABN validation with valid/invalid numbers
- [ ] Test content moderation with risky keywords
- [ ] Test reporting system from teen and employer accounts
- [ ] Test notification system (create, mark as read)
- [ ] Test hiring flow and teen notification
- [ ] Test parent email notification (if configured)
- [ ] Test map with verified vs unverified employers
- [ ] Test all admin moderation functions
- [ ] Test all RLS policies (try accessing data you shouldn't)
- [ ] Performance test with 100+ jobs on map

---

## 🔒 SECURITY FINAL CHECKLIST

- [ ] All tables have RLS enabled
- [ ] No sensitive data exposed in client-side code
- [ ] All admin functions require admin authentication
- [ ] Input validation on all forms
- [ ] SQL injection prevention (using parameterized queries)
- [ ] Rate limiting on login/signup
- [ ] HTTPS enforced
- [ ] Environment variables secured
- [ ] Error messages don't leak sensitive info

---

## 📊 MONITORING & ANALYTICS

Add these to admin dashboard:
- Daily report submission count
- Moderation queue size
- Verification success rate
- Parent notification delivery rate
- Average time to review reports

---

## IMPLEMENTATION TIMELINE

**Week 1:** ABN Verification + Content Moderation
**Week 2:** Report System + Admin Dashboard
**Week 3:** Notification System + Hiring Flow
**Week 4:** Parent System + Map Updates
**Week 5:** Legal Pages + Testing
**Week 6:** Polish + Production Deploy

---

**REMEMBER:** Always test in development first, maintain backups, and deploy incrementally!
