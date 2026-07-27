/// <reference types="vite/client" />
import { createClient } from '@supabase/supabase-js';
import { UserProfile, AppliedPolicy } from '../types';

const DEFAULT_SUPABASE_URL = 'https://wgbznwgtayojflwuazrt.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_BA0jK8qdM99-Epy6muD_4w_nZ8RY89t';

const getEnvVar = (key: string): string => {
  try {
    if (key === 'VITE_SUPABASE_URL') {
      return import.meta.env.VITE_SUPABASE_URL || (typeof process !== 'undefined' ? (process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL) : '') || DEFAULT_SUPABASE_URL;
    }
    if (key === 'VITE_SUPABASE_ANON_KEY') {
      return import.meta.env.VITE_SUPABASE_ANON_KEY || (typeof process !== 'undefined' ? (process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY) : '') || DEFAULT_SUPABASE_ANON_KEY;
    }
  } catch (e) {
    // fallback
  }
  return key === 'VITE_SUPABASE_URL' ? DEFAULT_SUPABASE_URL : DEFAULT_SUPABASE_ANON_KEY;
};

const supabaseUrl = getEnvVar('VITE_SUPABASE_URL');
const supabaseAnonKey = getEnvVar('VITE_SUPABASE_ANON_KEY');

export const supabase = createClient(
  supabaseUrl,
  supabaseAnonKey
);

/**
 * Supabase 에러 메시지를 사용자 친화적인 한국어 메시지로 변환합니다.
 */
export function getKoreanErrorMessage(error: any): string {
  if (!error) return '알 수 없는 오류가 발생했습니다.';

  console.error('[Supabase 인증 상세 에러 로그]:', error);

  const message = typeof error === 'string' ? error : (error.message || error.error_description || '');

  if (message.includes('Failed to fetch') || message.includes('NetworkError') || message.includes('fetch failed')) {
    return '서버 연결에 실패했습니다. 네트워크 상태를 확인하거나 잠시 후 다시 시도해 주세요.';
  }
  if (message.includes('Invalid login credentials') || message.includes('invalid_credentials')) {
    return '이메일 또는 비밀번호가 올바르지 않습니다.';
  }
  if (message.includes('User already registered') || message.includes('already registered')) {
    return '이미 가입된 이메일 주소입니다.';
  }
  if (message.includes('Password should be at least') || (message.includes('password') && message.includes('short'))) {
    return '비밀번호는 최소 6자 이상이어야 합니다.';
  }
  if (message.includes('invalid format') || message.includes('Unable to validate email') || message.includes('invalid email')) {
    return '올바른 이메일 형식이 아닙니다.';
  }
  if (message.includes('Email not confirmed')) {
    return '이메일 인증이 완료되지 않았습니다.';
  }
  if (message.includes('Rate limit exceeded')) {
    return '시도 횟수가 너무 많습니다. 잠시 후 다시 시도해주세요.';
  }

  // 영문 에러 메시지가 그대로 출력되는 것을 방지
  if (/^[A-Za-z0-9\s.,!?:;'"()-]+$/.test(message)) {
    return '서버 처리 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.';
  }

  return message || '인증 처리 중 오류가 발생했습니다.';
}

/* ========================================================
   Supabase Database (profiles, scraps, applied_policies) API
   ======================================================== */

/**
 * 1. 프로필 불러오기 (fetchUserProfile)
 */
export async function fetchUserProfile(userId: string): Promise<UserProfile | null> {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (error || !data) {
      return null;
    }

    return {
      name: data.name || '',
      birthDate: data.birth_date || '',
      age: data.age || 0,
      regionProvince: data.region_province || '',
      regionDistrict: data.region_district || '',
      jobStatus: data.job_status || '',
      incomeRange: data.income_range || 0,
      housingType: data.housing_type || '',
      householdType: data.household_type || '',
      householdRole: data.household_role || '세대원',
      interests: data.interests || []
    };
  } catch (err) {
    console.error('Error fetching profile:', err);
    return null;
  }
}

/**
 * 2. 프로필 저장 / 업데이트 (upsertUserProfile)
 */
export async function upsertUserProfile(userId: string, profile: UserProfile): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('profiles')
      .upsert({
        id: userId,
        name: profile.name,
        birth_date: profile.birthDate,
        age: profile.age,
        region_province: profile.regionProvince,
        region_district: profile.regionDistrict,
        job_status: profile.jobStatus,
        income_range: profile.incomeRange,
        housing_type: profile.housingType,
        household_type: profile.householdType,
        household_role: profile.householdRole || '세대원',
        interests: profile.interests,
        updated_at: new Date().toISOString()
      });

    if (error) {
      console.error('Error saving profile to Supabase:', error);
      return false;
    }
    return true;
  } catch (err) {
    console.error('Error saving profile:', err);
    return false;
  }
}

/**
 * 3. 스크랩 목록 불러오기 (fetchUserScraps)
 */
export async function fetchUserScraps(userId: string): Promise<string[]> {
  try {
    const { data, error } = await supabase
      .from('scraps')
      .select('policy_id')
      .eq('user_id', userId);

    if (error || !data) return [];
    return data.map((row: any) => row.policy_id);
  } catch (err) {
    console.error('Error fetching scraps:', err);
    return [];
  }
}

/**
 * 4. 스크랩 추가 / 삭제 (toggleUserScrap)
 */
export async function toggleUserScrap(userId: string, policyId: string, isScrapped: boolean): Promise<boolean> {
  try {
    if (isScrapped) {
      const { error } = await supabase
        .from('scraps')
        .delete()
        .eq('user_id', userId)
        .eq('policy_id', policyId);
      if (error) console.error('Error deleting scrap:', error);
    } else {
      const { error } = await supabase
        .from('scraps')
        .insert({
          user_id: userId,
          policy_id: policyId
        });
      if (error) console.error('Error inserting scrap:', error);
    }
    return true;
  } catch (err) {
    console.error('Error toggling scrap:', err);
    return false;
  }
}

/**
 * 5. 신청 내역 불러오기 (fetchUserApplications)
 */
export async function fetchUserApplications(userId: string): Promise<AppliedPolicy[]> {
  try {
    const { data, error } = await supabase
      .from('applied_policies')
      .select('policy_id, applied_at, status, memo')
      .eq('user_id', userId);

    if (error || !data) return [];

    return data.map((row: any) => ({
      policyId: row.policy_id,
      appliedAt: row.applied_at || new Date().toISOString().split('T')[0],
      status: row.status as AppliedPolicy['status'],
      memo: row.memo || ''
    }));
  } catch (err) {
    console.error('Error fetching applications:', err);
    return [];
  }
}

/**
 * 6. 신청 내역 추가 / 업데이트 (saveUserApplication)
 */
export async function saveUserApplication(
  userId: string, 
  policyId: string, 
  status: AppliedPolicy['status'] = '신청 완료', 
  memo: string = ''
): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('applied_policies')
      .upsert({
        user_id: userId,
        policy_id: policyId,
        status: status,
        memo: memo,
        updated_at: new Date().toISOString()
      }, { onConflict: 'user_id,policy_id' });

    if (error) console.error('Error saving application:', error);
    return !error;
  } catch (err) {
    console.error('Error saving application:', err);
    return false;
  }
}

/**
 * 7. 신청 내역 취소 / 삭제 (deleteUserApplication)
 */
export async function deleteUserApplication(userId: string, policyId: string): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('applied_policies')
      .delete()
      .eq('user_id', userId)
      .eq('policy_id', policyId);

    if (error) console.error('Error deleting application:', error);
    return !error;
  } catch (err) {
    console.error('Error deleting application:', err);
    return false;
  }
}

/* ========================================================
   Supabase policies_cache — 온통청년 API 캐시 (24h TTL)
   ======================================================== */

const CACHE_TTL_HOURS = 24;

/**
 * 8. 캐시된 정책 목록 조회
 *    regionKey: 시도 zipCd 앞 2자리 (예: '11'=서울, 'all'=전국)
 *    categories: lclsfNm 목록 (빈 배열이면 전체)
 */
export async function fetchCachedPolicies(
  regionKey: string,
  categories: string[] = []
): Promise<any[] | null> {
  try {
    const cutoff = new Date(Date.now() - CACHE_TTL_HOURS * 60 * 60 * 1000).toISOString();

    let query = supabase
      .from('policies_cache')
      .select('data')
      .eq('region_key', regionKey)
      .gt('fetched_at', cutoff);

    if (categories.length > 0) {
      query = query.in('category', categories);
    }

    const { data, error } = await query.limit(30);
    if (error || !data || data.length === 0) return null;

    return data.map((row: any) => row.data);
  } catch (err) {
    console.error('Error fetching cached policies:', err);
    return null;
  }
}

/**
 * 9. 정책 목록 캐시 저장 (upsert)
 */
export async function upsertPoliciesCache(
  policies: any[],
  regionKey: string
): Promise<void> {
  try {
    const rows = policies.map((p: any) => ({
      plcy_no: p.id,
      data: p,
      region_key: regionKey,
      category: p.category || null,
      fetched_at: new Date().toISOString(),
    }));

    const { error } = await supabase
      .from('policies_cache')
      .upsert(rows, { onConflict: 'plcy_no' });

    if (error) console.error('Error upserting policies cache:', error);
  } catch (err) {
    console.error('Error upserting policies cache:', err);
  }
}

