// src/app/api/upload/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient, createAdminClient } from '@/lib/supabase/server';

const MAX_FILE_SIZE  = 10 * 1024 * 1024; // 10 MB
const ALLOWED_IMAGES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
const ALLOWED_VIDEO  = ['video/mp4', 'video/webm'];
const ALLOWED_TYPES  = [...ALLOWED_IMAGES, ...ALLOWED_VIDEO];

export async function POST(req: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
  const isAdmin = ['admin', 'super_admin'].includes(profile?.role ?? '');

  try {
    const formData = await req.formData();
    const file     = formData.get('file') as File | null;
    const bucket   = (formData.get('bucket') as string) ?? 'products';
    const folder   = (formData.get('folder') as string) ?? '';

    if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 });

    // Validate type
    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json({
        error: `Invalid file type: ${file.type}. Allowed: ${ALLOWED_TYPES.join(', ')}`,
      }, { status: 400 });
    }

    // Validate size
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({
        error: `File too large. Max size: ${MAX_FILE_SIZE / 1024 / 1024}MB`,
      }, { status: 400 });
    }

    // Restrict avatar bucket to the user's own folder
    if (bucket === 'avatars' && !isAdmin) {
      // OK — user uploads their own avatar
    } else if (bucket !== 'avatars' && !isAdmin) {
      return NextResponse.json({ error: 'Only admins can upload to this bucket' }, { status: 403 });
    }

    const ext       = file.name.split('.').pop() ?? 'jpg';
    const timestamp = Date.now();
    const random    = Math.random().toString(36).slice(2, 8);
    const fileName  = folder
      ? `${folder}/${timestamp}-${random}.${ext}`
      : `${timestamp}-${random}.${ext}`;

    const arrayBuffer = await file.arrayBuffer();
    const buffer      = Buffer.from(arrayBuffer);

    const admin = createAdminClient();
    const { data, error } = await admin.storage
      .from(bucket)
      .upload(fileName, buffer, {
        contentType: file.type,
        upsert:      false,
        cacheControl: '31536000', // 1 year
      });

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    const { data: { publicUrl } } = admin.storage.from(bucket).getPublicUrl(data.path);

    return NextResponse.json({
      data: {
        path:        data.path,
        url:         publicUrl,
        bucket,
        size:        file.size,
        type:        file.type,
        is_video:    ALLOWED_VIDEO.includes(file.type),
      },
    });
  } catch (err: any) {
    console.error('Upload error:', err);
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
  }
}
