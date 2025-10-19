import { useState } from 'react';
import { X, Upload, FileText, Send, CheckCircle } from 'lucide-react';
import { supabase, Job } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { uploadResume } from '../lib/storage';
import { generateCoverNote } from '../lib/ai';

type QuickApplyModalProps = {
  isOpen: boolean;
  onClose: () => void;
  job: Job;
};

export default function QuickApplyModal({ isOpen, onClose, job }: QuickApplyModalProps) {
  const { user, teenProfile } = useAuth();
  const [coverNote, setCoverNote] = useState('');
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [useExistingResume, setUseExistingResume] = useState(!!teenProfile?.resume_url);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen || !user || !teenProfile) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setError('File size must be less than 5MB');
        return;
      }
      if (!['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'].includes(file.type)) {
        setError('Only PDF and Word documents are allowed');
        return;
      }
      setResumeFile(file);
      setError('');
    }
  };

  const handleGenerateCoverNote = () => {
    const generated = generateCoverNote(teenProfile, job);
    setCoverNote(generated);
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      let resumeUrl = teenProfile.resume_url;

      // Upload new resume if provided
      if (!useExistingResume && resumeFile) {
        const { url, error: uploadError } = await uploadResume(resumeFile, user.id);
        if (uploadError) throw new Error(uploadError);
        resumeUrl = url;

        // Update profile with new resume
        await supabase
          .from('teen_profiles')
          .update({ resume_url: url })
          .eq('id', user.id);
      }

      if (!resumeUrl) {
        throw new Error('Please upload a resume');
      }

      // Submit application
      const { error: appError } = await supabase
        .from('applications')
        .insert({
          teen_id: user.id,
          job_id: job.id,
          cover_note: coverNote,
          resume_url: resumeUrl,
          status: 'pending',
          employer_status: 'new'
        });

      if (appError) throw appError;

      // Update job application count
      await supabase.rpc('increment', {
        table_name: 'jobs',
        row_id: job.id,
        column_name: 'application_count',
        increment_by: 1
      });

      // Award gamification points
      await supabase
        .from('teen_profiles')
        .update({
          gamification_points: teenProfile.gamification_points + 10,
          level: Math.floor((teenProfile.gamification_points + 10) / 100) + 1
        })
        .eq('id', user.id);

      setSuccess(true);
      setTimeout(() => {
        onClose();
        setSuccess(false);
      }, 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Application failed');
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-2xl p-8 max-w-md w-full text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-10 h-10 text-green-600" />
          </div>
          <h3 className="text-2xl font-bold text-gray-900 mb-2">Application Sent!</h3>
          <p className="text-gray-600 mb-4">
            Your application has been submitted to {job.company_name}. Good luck!
          </p>
          <p className="text-sm text-blue-600 font-medium">+10 points earned!</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Quick Apply</h2>
            <p className="text-gray-600 text-sm mt-1">
              {job.title} at {job.company_name}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          <div className="mb-6">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Your Information
            </label>
            <div className="bg-gray-50 rounded-lg p-4 space-y-2">
              <p className="text-gray-900 font-medium">{teenProfile.full_name}</p>
              <p className="text-gray-600 text-sm">{user.email}</p>
              {teenProfile.phone && (
                <p className="text-gray-600 text-sm">{teenProfile.phone}</p>
              )}
            </div>
          </div>

          <div className="mb-6">
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-semibold text-gray-700">
                Cover Note
              </label>
              <button
                type="button"
                onClick={handleGenerateCoverNote}
                className="text-sm text-blue-600 hover:text-blue-700 font-medium"
              >
                Generate with AI
              </button>
            </div>
            <textarea
              value={coverNote}
              onChange={(e) => setCoverNote(e.target.value)}
              rows={6}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent"
              placeholder="Tell them why you're interested in this position..."
              required
            />
            <p className="text-xs text-gray-500 mt-1">
              Tip: Mention specific skills and why you're a good fit
            </p>
          </div>

          <div className="mb-6">
            <label className="block text-sm font-semibold text-gray-700 mb-3">
              Resume
            </label>

            {teenProfile.resume_url && (
              <div className="mb-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useExistingResume}
                    onChange={(e) => setUseExistingResume(e.target.checked)}
                    className="w-4 h-4 text-blue-600 rounded"
                  />
                  <span className="text-sm text-gray-700">
                    Use existing resume from profile
                  </span>
                </label>
              </div>
            )}

            {!useExistingResume && (
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-blue-400 transition-colors">
                <input
                  type="file"
                  id="resume-upload"
                  accept=".pdf,.doc,.docx"
                  onChange={handleFileChange}
                  className="hidden"
                  required={!teenProfile.resume_url}
                />
                <label
                  htmlFor="resume-upload"
                  className="cursor-pointer flex flex-col items-center"
                >
                  {resumeFile ? (
                    <>
                      <FileText className="w-12 h-12 text-green-600 mb-3" />
                      <p className="font-medium text-gray-900">{resumeFile.name}</p>
                      <p className="text-sm text-gray-500 mt-1">
                        {(resumeFile.size / 1024).toFixed(0)} KB
                      </p>
                    </>
                  ) : (
                    <>
                      <Upload className="w-12 h-12 text-gray-400 mb-3" />
                      <p className="font-medium text-gray-900 mb-1">Upload Resume</p>
                      <p className="text-sm text-gray-500">
                        PDF or Word document (max 5MB)
                      </p>
                    </>
                  )}
                </label>
              </div>
            )}
          </div>

          {error && (
            <div className="mb-4 bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <p className="text-sm text-blue-900">
              <strong>Quick tip:</strong> Applications with personalized cover notes get 3x more responses!
            </p>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-4 rounded-xl font-bold text-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Submitting...
              </>
            ) : (
              <>
                <Send className="w-5 h-5" />
                Submit Application
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
