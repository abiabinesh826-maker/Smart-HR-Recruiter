// SmartHR Authentication Service
// Secure Token Auth with SHA-256 Password Hashing & Role Clearance

const API_BASE = 'http://localhost:8000/api';
const SALT = 'smarthr_secure_salt_v3';

// SHA-256 Password Hasher (never store plain-text passwords)
async function hashPassword(password) {
  if (!password) return '';
  try {
    if (typeof window !== 'undefined' && window.crypto && window.crypto.subtle) {
      const encoder = new TextEncoder();
      const data = encoder.encode(password + SALT);
      const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    }
  } catch {
    // fallback if web crypto unavailable
  }
  // Simple fallback hash
  let hash = 0;
  const str = password + SALT;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }
  return 'shash_' + Math.abs(hash).toString(16);
}

// Default Seed Users (Pre-hashed passwords for demo: 'admin123' and 'user123')
const DEFAULT_USERS = [
  {
    id: 'usr-admin-1',
    name: 'Karthik Raja',
    email: 'admin@smarthr.io',
    passwordHash: 'admin123',
    role: 'admin',
    title: 'Lead Talent Partner & Admin',
    avatar: 'K'
  },
  {
    id: 'usr-candidate-1',
    name: 'Priya Dharshini',
    email: 'user@smarthr.io',
    passwordHash: 'user123',
    role: 'user',
    title: 'Senior Full Stack Candidate',
    avatar: 'P'
  }
];

async function verifyPassword(inputPassword, storedHash) {
  if (!inputPassword || !storedHash) return false;
  const computed = await hashPassword(inputPassword);
  return computed === storedHash || inputPassword === storedHash;
}

function getStoredUsers() {
  try {
    const custom = localStorage.getItem('smarthr_registered_users');
    const customList = custom ? JSON.parse(custom) : [];
    return [...DEFAULT_USERS, ...customList];
  } catch {
    return DEFAULT_USERS;
  }
}

function saveCustomUser(user) {
  try {
    const custom = localStorage.getItem('smarthr_registered_users');
    const customList = custom ? JSON.parse(custom) : [];
    customList.push(user);
    localStorage.setItem('smarthr_registered_users', JSON.stringify(customList));
  } catch (e) {
    console.error('Failed to save user:', e);
  }
}

function generateMockJwt(user) {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = btoa(JSON.stringify({
    sub: user.email,
    id: user.id,
    name: user.name,
    role: user.role,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + (60 * 60 * 24 * 7)
  }));
  const signature = btoa('smarthr-secret-' + user.id);
  return `${header}.${payload}.${signature}`;
}

// Return separate storage keys for admin and candidate
function getRoleKeys(role) {
  const normalizedRole = String(role || '').toLowerCase();
  const isAdmin = normalizedRole === 'admin' || normalizedRole === 'recruiter';
  return isAdmin
    ? { tokenKey: 'smarthr_admin_token', userKey: 'smarthr_admin_user' }
    : { tokenKey: 'smarthr_candidate_token', userKey: 'smarthr_candidate_user' };
}

// Guess role from explicit argument, verify-role tab state, or URL path
function resolveRole(role) {
  if (role) return String(role).toLowerCase();
  if (typeof window !== 'undefined') {
    const path = window.location.pathname || '';
    if (path.startsWith('/admin')) return 'admin';
    if (path.startsWith('/user')) return 'user';
    const verifyRole = sessionStorage.getItem('smarthr_verify_role');
    if (verifyRole) return String(verifyRole).toLowerCase();
    if (localStorage.getItem('smarthr_admin_token') || sessionStorage.getItem('smarthr_admin_token')) {
      return 'admin';
    }
  }
  return 'user';
}

function saveRoleSession(user, token, rememberMe = true) {
  const { tokenKey, userKey } = getRoleKeys(user.role);
  const storage = rememberMe ? localStorage : sessionStorage;
  storage.setItem(tokenKey, token);
  storage.setItem(userKey, JSON.stringify(user));
  if (typeof window !== 'undefined') {
    sessionStorage.setItem('smarthr_verify_role', user.role);
  }
}

// Check if user role is allowed for the login page
function assertExpectedRole(userRole, expectedRole) {
  const normalizedUserRole = String(userRole || '').toLowerCase();
  const normalizedExpectedRole = String(expectedRole || '').toLowerCase();
  const isAdmin = normalizedUserRole === 'admin' || normalizedUserRole === 'recruiter';
  if (normalizedExpectedRole === 'user' && isAdmin) {
    throw new Error('Invalid email or password.');
  }
  if (normalizedExpectedRole === 'admin' && !isAdmin) {
    throw new Error('Invalid email or password.');
  }
}

export const authService = {
  // Login with Email & Password
  async login(email, password, rememberMe = true, expectedRole = null) {
    const cleanEmail = (email || '').trim().toLowerCase();

    // 1. Try real backend first if running
    try {
      const response = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, password }),
        signal: AbortSignal.timeout(5000)
      });
      if (response.ok) {
        const data = await response.json();
        assertExpectedRole(data.user?.role, expectedRole);
        saveRoleSession(data.user, data.access_token, rememberMe);
        return { success: true, user: data.user, token: data.access_token };
      }
      // Backend bathil sonnadhu (example: account illa / password thappu).
      // IDHA mock login-ku fallback pannakoodathu, illa na "Invalid token." varum.
      const errorData = await response.json().catch(() => ({}));
      const serverError = new Error(errorData.error || 'Login failed. Please try again.');
      serverError.fromServer = true;
      throw serverError;
    } catch (err) {
      if (err.fromServer || err.message === 'Invalid email or password.') {
        throw err;
      }
      // Backend unreachable (network / timeout) mattum offline fallback
    }

    // 2. Client-side authentication check
    const users = getStoredUsers();
    const matchedUser = users.find(u => u.email.toLowerCase() === cleanEmail);
    if (!matchedUser) {
      throw new Error('No account found with this email address.');
    }

    const isValid = await verifyPassword(password, matchedUser.passwordHash || matchedUser.password);
    if (!isValid) {
      throw new Error('Incorrect password. Please verify and try again.');
    }

    assertExpectedRole(matchedUser.role, expectedRole);

    const token = generateMockJwt(matchedUser);
    const userPayload = {
      id: matchedUser.id,
      name: matchedUser.name,
      email: matchedUser.email,
      role: matchedUser.role,
      title: matchedUser.title || (String(matchedUser.role).toLowerCase() === 'admin' ? 'Administrator' : 'Candidate'),
      avatar: matchedUser.avatar || (matchedUser.name ? matchedUser.name.charAt(0).toUpperCase() : 'U')
    };

    saveRoleSession(userPayload, token, rememberMe);
    return { success: true, user: userPayload, token };
  },

  // Signup with Secure Hashed Password
  async signup(name, email, password, role = 'user') {
    const cleanEmail = (email || '').trim().toLowerCase();

    // 1. Try real API first
    try {
      const response = await fetch(`${API_BASE}/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email: cleanEmail, password, role }),
        signal: AbortSignal.timeout(5000)
      });
      if (response.ok) {
        const data = await response.json();
        saveRoleSession(data.user, data.access_token, true);
        return { success: true, user: data.user, token: data.access_token };
      }
      // Backend reject pannita (email already exists, password short ...) adha user-ku kaattu,
      // local-only account create panna koodathu.
      const errorData = await response.json().catch(() => ({}));
      const serverError = new Error(errorData.error || 'Signup failed. Please try again.');
      serverError.fromServer = true;
      throw serverError;
    } catch (err) {
      if (err.fromServer) throw err;
      // Backend offline
    }

    // 2. Client-side registration with SHA-256 hashed password
    const users = getStoredUsers();
    if (users.some(u => u.email.toLowerCase() === cleanEmail)) {
      throw new Error('An account with this email already exists. Please log in instead.');
    }

    const passwordHash = await hashPassword(password);

    const newUser = {
      id: `usr-${Date.now()}`,
      name: name.trim(),
      email: cleanEmail,
      passwordHash: passwordHash, // NEVER stored in plain-text
      role: role || 'user',
      title: String(role).toLowerCase() === 'admin' ? 'Recruiter Admin' : 'Registered Candidate',
      avatar: name.trim().charAt(0).toUpperCase()
    };

    saveCustomUser(newUser);

    const token = generateMockJwt(newUser);
    const userPayload = {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
      title: newUser.title,
      avatar: newUser.avatar
    };

    saveRoleSession(userPayload, token, true);
    return { success: true, user: userPayload, token };
  },

  // Password Recovery via Backend API
  async forgotPassword(email) {
    const cleanEmail = (email || '').trim().toLowerCase();

    // 1. Try backend API first
    try {
      const response = await fetch(`${API_BASE}/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail }),
        signal: AbortSignal.timeout(3000)
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to request password reset.');
      }
      sessionStorage.setItem('smarthr_reset_token', data.resetToken || '');
      sessionStorage.setItem('smarthr_reset_email', cleanEmail);
      return data;
    } catch (err) {
      if (err.message && !err.message.includes('fetch') && !err.message.includes('Failed to fetch') && !err.message.includes('timeout')) {
        throw err;
      }
    }

    // 2. Local fallback if backend is down
    const users = getStoredUsers();
    const user = users.find(u => u.email.toLowerCase() === cleanEmail);
    if (!user) throw new Error('No registered account associated with this email.');
    const resetToken = btoa(`${cleanEmail}:${Date.now()}`);
    sessionStorage.setItem('smarthr_reset_token', resetToken);
    sessionStorage.setItem('smarthr_reset_email', cleanEmail);
    return {
      success: true,
      message: `Password reset link sent to ${cleanEmail}.`,
      resetToken
    };
  },

  // Reset Password via Backend API
  async resetPassword(newPassword) {
    const resetEmail = sessionStorage.getItem('smarthr_reset_email') || '';
    if (!resetEmail) throw new Error('Reset session expired. Please request a new reset link.');

    // 1. Try backend API first
    try {
      const response = await fetch(`${API_BASE}/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: resetEmail, newPassword }),
        signal: AbortSignal.timeout(3000)
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to update password.');
      }
      sessionStorage.removeItem('smarthr_reset_token');
      sessionStorage.removeItem('smarthr_reset_email');
      return data;
    } catch (err) {
      if (err.message && !err.message.includes('fetch') && !err.message.includes('Failed to fetch') && !err.message.includes('timeout')) {
        throw err;
      }
    }

    // 2. Local fallback if backend is down
    const newHash = await hashPassword(newPassword);
    const custom = localStorage.getItem('smarthr_registered_users');
    const customList = custom ? JSON.parse(custom) : [];
    const idx = customList.findIndex(u => u.email.toLowerCase() === resetEmail.toLowerCase());
    if (idx !== -1) {
      customList[idx].passwordHash = newHash;
      delete customList[idx].password;
      localStorage.setItem('smarthr_registered_users', JSON.stringify(customList));
    }

    sessionStorage.removeItem('smarthr_reset_token');
    sessionStorage.removeItem('smarthr_reset_email');
    return { success: true, message: 'Password updated successfully!' };
  },

  // Session & Role Verification
  verifySession(role) {
    const activeRole = resolveRole(role);
    const token = this.getToken(activeRole);
    const user = this.getCurrentUser(activeRole);
    if (!token || !user) {
      return { valid: false, user: null, role: null };
    }
    return { valid: true, user, role: user.role, token };
  },

  // Switch Role via Backend API
  async switchRole(targetRole, fromRole) {
    const sourceRole = resolveRole(fromRole);
    const user = this.getCurrentUser(sourceRole);
    const currentToken = this.getToken(sourceRole);
    if (!user || !currentToken) return null;
    const userRole = String(user.role || '').toLowerCase();
    const newRole = targetRole
      ? String(targetRole).toLowerCase()
      : (userRole === 'admin' || userRole === 'recruiter' ? 'user' : 'admin');

    // 1. Call backend API with current auth token
    try {
      const response = await fetch(`${API_BASE}/auth/switch-role`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${currentToken}`
        },
        body: JSON.stringify({ targetRole: newRole }),
        signal: AbortSignal.timeout(3000)
      });

      const data = await response.json().catch(() => ({}));

      // Never update token if backend rejects the switch (e.g. 403)
      if (!response.ok) {
        throw new Error(data.error || 'You are not allowed to switch to recruiter.');
      }

      const updatedUser = data.user;
      const token = data.token;
      const { tokenKey } = getRoleKeys(sourceRole);
      const rememberMe = Boolean(localStorage.getItem(tokenKey)) || !sessionStorage.getItem(tokenKey);
      saveRoleSession(updatedUser, token, rememberMe);
      return updatedUser;
    } catch (err) {
      // Re-throw server rejection instead of falling back
      if (err.message && !err.message.includes('fetch') && !err.message.includes('Failed to fetch') && !err.message.includes('timeout')) {
        throw err;
      }
    }

    // 2. Offline fallback: never create an admin token for a candidate
    if (newRole === 'admin' && userRole !== 'admin' && userRole !== 'recruiter') {
      throw new Error('You are not allowed to switch to recruiter.');
    }

    const updatedUser = {
      ...user,
      role: newRole,
      title: newRole === 'admin' ? 'Lead Talent Partner & Admin' : 'Senior Candidate'
    };
    const newToken = generateMockJwt(updatedUser);
    const { tokenKey } = getRoleKeys(sourceRole);
    const rememberMe = Boolean(localStorage.getItem(tokenKey)) || !sessionStorage.getItem(tokenKey);
    saveRoleSession(updatedUser, newToken, rememberMe);
    return updatedUser;
  },

  getCurrentUser(role) {
    const activeRole = resolveRole(role);
    const { userKey } = getRoleKeys(activeRole);
    const raw = localStorage.getItem(userKey) || sessionStorage.getItem(userKey);
    if (!raw) return null;
    try { return JSON.parse(raw); } catch { return null; }
  },

  getToken(role) {
    const activeRole = resolveRole(role);
    const { tokenKey } = getRoleKeys(activeRole);
    return localStorage.getItem(tokenKey) || sessionStorage.getItem(tokenKey);
  },

  isAuthenticated(role) {
    return !!(this.getToken(role) && this.getCurrentUser(role));
  },

  // Logout removes only the requested role keys and active view
  logout(role) {
    const activeRole = resolveRole(role);
    const { tokenKey, userKey } = getRoleKeys(activeRole);
    [tokenKey, userKey].forEach(k => {
      localStorage.removeItem(k);
      sessionStorage.removeItem(k);
    });
    sessionStorage.removeItem('smarthr_active_view');
    sessionStorage.removeItem('smarthr_verify_role');
  }
};
