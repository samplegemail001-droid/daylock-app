// Reference integration snippet for connecting DAYLOCK to Supabase Auth (HTTPS).
// Load @supabase/supabase-js@2 from CDN before using this script.
// NEVER put your Supabase service_role key in client/Android code.
// Only use your public Project URL and public anon key (protected by Row Level Security).

const SUPABASE_URL = 'REPLACE_WITH_YOUR_HTTPS_PROJECT_URL';
const SUPABASE_ANON_KEY = 'REPLACE_WITH_YOUR_PUBLIC_ANON_KEY';

// Helper: Supabase Auth uses email internally, so unique usernames map cleanly to a
// synthetic internal identifier while keeping usernames unique in public.profiles.
function usernameToAuthEmail(username) {
  return `${username.trim().toLowerCase()}@users.daylock.invalid`;
}

// 1. Register a new user
export async function registerUser(client, { fullName, username, password, confirmPassword }) {
  const cleanUser = username.trim().toLowerCase();
  if (fullName.trim().length < 2) throw new Error('Enter your full name.');
  if (!/^[a-z0-9_]{3,24}$/.test(cleanUser)) {
    throw new Error('Username must be 3-24 characters (lowercase letters, numbers, or _).');
  }
  if (password.length < 8) throw new Error('Password must be at least 8 characters.');
  if (password !== confirmPassword) throw new Error('Passwords do not match.');

  const { data: taken } = await client.rpc('is_username_taken', { candidate: cleanUser });
  if (taken) throw new Error('That username is already taken.');

  const { data, error } = await client.auth.signUp({
    email: usernameToAuthEmail(cleanUser),
    password
  });
  if (error) throw error;

  const userId = data.user?.id;
  if (!userId) throw new Error('Registration failed. Please try again.');

  const { error: profileErr } = await client.from('profiles').insert({
    id: userId,
    full_name: fullName.trim(),
    username: cleanUser
  });
  if (profileErr) throw profileErr;
  return data.user;
}

// 2. Log in an existing user
export async function loginUser(client, { username, password }) {
  const cleanUser = username.trim().toLowerCase();
  if (!cleanUser || !password) throw new Error('Enter your username and password.');

  const { data, error } = await client.auth.signInWithPassword({
    email: usernameToAuthEmail(cleanUser),
    password
  });
  if (error) throw new Error('Invalid username or password.');
  return data.user;
}

// 3. Load and save private per-user DAYLOCK state
export async function loadUserData(client, userId) {
  const { data, error } = await client
    .from('user_app_data')
    .select('data')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return data?.data || null;
}

export async function saveUserData(client, userId, appState) {
  const { error } = await client
    .from('user_app_data')
    .upsert({ user_id: userId, data: appState, updated_at: new Date().toISOString() });
  if (error) throw error;
}

// 4. Logout
export async function logoutUser(client) {
  await client.auth.signOut();
}
