import { supabase } from './supabase';

const RESUME_BUCKET = 'resumes';
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
];

export async function uploadResume(file: File, userId: string): Promise<{ url: string; error: string | null }> {
  try {
    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      return { url: '', error: 'File size must be less than 5MB' };
    }

    // Validate file type
    if (!ALLOWED_TYPES.includes(file.type)) {
      return { url: '', error: 'Only PDF and Word documents are allowed' };
    }

    // Create unique filename
    const fileExt = file.name.split('.').pop();
    const fileName = `${userId}-${Date.now()}.${fileExt}`;
    const filePath = `${userId}/${fileName}`;

    // Upload to Supabase Storage
    const { data, error } = await supabase.storage
      .from(RESUME_BUCKET)
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false
      });

    if (error) {
      throw error;
    }

    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from(RESUME_BUCKET)
      .getPublicUrl(data.path);

    return { url: publicUrl, error: null };
  } catch (error) {
    console.error('Upload error:', error);
    return { url: '', error: error instanceof Error ? error.message : 'Upload failed' };
  }
}

export async function deleteResume(url: string): Promise<{ error: string | null }> {
  try {
    // Extract path from URL
    const path = url.split('/').slice(-2).join('/');

    const { error } = await supabase.storage
      .from(RESUME_BUCKET)
      .remove([path]);

    if (error) throw error;

    return { error: null };
  } catch (error) {
    console.error('Delete error:', error);
    return { error: error instanceof Error ? error.message : 'Delete failed' };
  }
}

export function getResumeUrl(path: string): string {
  const { data: { publicUrl } } = supabase.storage
    .from(RESUME_BUCKET)
    .getPublicUrl(path);
  return publicUrl;
}

export async function ensureStorageBucket(): Promise<void> {
  try {
    const { data: buckets } = await supabase.storage.listBuckets();
    const bucketExists = buckets?.some(b => b.name === RESUME_BUCKET);

    if (!bucketExists) {
      await supabase.storage.createBucket(RESUME_BUCKET, {
        public: true,
        fileSizeLimit: MAX_FILE_SIZE,
        allowedMimeTypes: ALLOWED_TYPES
      });
    }
  } catch (error) {
    console.error('Bucket creation error:', error);
  }
}
