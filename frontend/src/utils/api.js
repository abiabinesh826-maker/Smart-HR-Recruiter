// SmartHR Frontend API Service
// Connects to Node.js / Express backend with instant mock fallback

import { INITIAL_JOBS, INITIAL_CANDIDATES } from '../data/mockData';

const API_BASE = 'http://localhost:8000/api';

// Pick token keys based on current page path (/admin or /user)
function getPathRoleInfo() {
  const path = typeof window !== 'undefined' ? (window.location.pathname || '') : '';
  if (path.startsWith('/admin')) {
    return {
      role: 'admin',
      tokenKey: 'smarthr_admin_token',
      userKey: 'smarthr_admin_user'
    };
  }
  if (path.startsWith('/user')) {
    return {
      role: 'user',
      tokenKey: 'smarthr_candidate_token',
      userKey: 'smarthr_candidate_user'
    };
  }
  return null;
}

// Clear only the current role session and redirect to /login
function clearRoleSessionAndRedirect(roleInfo) {
  if (!roleInfo) return;
  localStorage.removeItem(roleInfo.tokenKey);
  localStorage.removeItem(roleInfo.userKey);
  sessionStorage.removeItem(roleInfo.tokenKey);
  sessionStorage.removeItem(roleInfo.userKey);
  if (roleInfo.role === 'admin') {
    sessionStorage.removeItem('smarthr_active_view');
  }
  const loginPath = roleInfo.role === 'admin' ? '/admin/login' : '/login';
  if (typeof window !== 'undefined' && window.location.pathname !== loginPath) {
    window.location.replace(loginPath);
  }
}

// Read token for current path
function getTokenForCurrentPath() {
  const roleInfo = getPathRoleInfo();
  if (!roleInfo) return { roleInfo: null, token: '' };
  const token = localStorage.getItem(roleInfo.tokenKey) || sessionStorage.getItem(roleInfo.tokenKey) || '';
  return { roleInfo, token };
}

// Simple helper for api calls with role-scoped auth header
export async function apiFetch(endpoint, options = {}) {
  const { roleInfo, token } = getTokenForCurrentPath();
  if (roleInfo && !token) {
    clearRoleSessionAndRedirect(roleInfo);
    throw new Error('Authentication required');
  }

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers
  });

  if (roleInfo && response.status === 401) {
    clearRoleSessionAndRedirect(roleInfo);
  }
  return response;
}

// helper to get auth token
function getAuthHeader() {
  const { token } = getTokenForCurrentPath();
  if (token) {
    return { 'Authorization': `Bearer ${token}` };
  }
  return {};
}

// helper for fetch calls with timeout and auth header
async function fetchWithTimeout(resource, options = {}) {
  const { timeout = 3000 } = options;
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(resource, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader(),
        ...(options.headers || {})
      }
    });
    clearTimeout(id);
    if (response.status === 401) {
      const { roleInfo } = getTokenForCurrentPath();
      clearRoleSessionAndRedirect(roleInfo);
    }
    return response;
  } catch (error) {
    clearTimeout(id);
    throw error;
  }
}

async function readApiResponse(response, fallbackMessage) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || fallbackMessage);
  }
  return data;
}

export const api = {
  // Jobs API
  jobs: {
    async getAll() {
      try {
        const res = await fetchWithTimeout(`${API_BASE}/jobs`);
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.jobs) && data.jobs.length > 0) {
            return data.jobs;
          }
        }
      } catch {
        // Backend offline, fallback to mock/local
      }
      return INITIAL_JOBS;
    },

    async create(jobData) {
      try {
        const res = await fetchWithTimeout(`${API_BASE}/jobs`, {
          method: 'POST',
          body: JSON.stringify(jobData)
        });
        if (res.ok) {
          const data = await res.json();
          return data.job;
        }
      } catch {
        // Local fallback
      }
      return { id: `job-${Date.now()}`, ...jobData, applicants: 0, status: 'Active' };
    },

    async delete(id) {
      try {
        await fetchWithTimeout(`${API_BASE}/jobs/${id}`, { method: 'DELETE' });
      } catch {
        // Local fallback
      }
      return true;
    }
  },

  // Candidates API
  candidates: {
    async getAll() {
      try {
        const res = await fetchWithTimeout(`${API_BASE}/candidates`);
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.candidates)) {
            localStorage.setItem('smarthr_cached_candidates', JSON.stringify(data.candidates));
            return data.candidates;
          }
        }
      } catch {
        // Backend offline, fallback
      }
      try {
        const cached = localStorage.getItem('smarthr_cached_candidates');
        if (cached) return JSON.parse(cached);
      } catch {}
      return INITIAL_CANDIDATES;
    },

    async create(candidateData) {
      try {
        const res = await fetchWithTimeout(`${API_BASE}/candidates`, {
          method: 'POST',
          body: JSON.stringify(candidateData)
        });
        if (res.ok) {
          const data = await res.json();
          return data.candidate;
        }
      } catch {
        // Local fallback
      }
      return { id: `cand-${Date.now()}`, stage: 'screen', ...candidateData };
    },

    async updateStage(id, stage) {
      try {
        const res = await fetchWithTimeout(`${API_BASE}/candidates/${id}/stage`, {
          method: 'PATCH',
          body: JSON.stringify({ stage })
        });
        if (res.ok) {
          const data = await res.json();
          return data.candidate;
        }
      } catch {
        // Local fallback
      }
      return null;
    },

    async updateNotes(id, notes) {
      try {
        const res = await fetchWithTimeout(`${API_BASE}/candidates/${id}/notes`, {
          method: 'PATCH',
          body: JSON.stringify({ notes })
        });
        if (res.ok) {
          const data = await res.json();
          return data.candidate;
        }
      } catch {
        // Local fallback
      }
      return null;
    },

    async delete(id) {
      try {
        await fetchWithTimeout(`${API_BASE}/candidates/${id}`, { method: 'DELETE' });
      } catch {
        // Local fallback
      }
    },

    async getProfile(id) {
      const res = await apiFetch(`/candidates/${encodeURIComponent(id)}/profile`);
      return readApiResponse(res, 'Unable to load candidate profile.');
    },

    async downloadResume(id, fallbackName = 'resume') {
      const res = await apiFetch(`/candidates/${encodeURIComponent(id)}/resume`);
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Unable to download resume.');
      }
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fallbackName || 'resume';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    }
  },

  // AI Agents API
  ai: {
    async screenResume(jobId, resumeText, candidateName, candidateEmail) {
      try {
        const res = await fetchWithTimeout(`${API_BASE}/ai/screen-resume`, {
          method: 'POST',
          body: JSON.stringify({ jobId, resumeText, candidateName, candidateEmail }),
          timeout: 4000
        });
        if (res.ok) {
          const data = await res.json();
          return data.analysis;
        }
      } catch {
        // Fallback to client-side rule evaluation if backend offline
      }
      return null;
    },

    async copilotChat(message) {
      try {
        const res = await fetchWithTimeout(`${API_BASE}/ai/copilot-chat`, {
          method: 'POST',
          body: JSON.stringify({ message }),
          timeout: 4000
        });
        if (res.ok) {
          const data = await res.json();
          return data.reply;
        }
      } catch {
        // Fallback
      }
      return null;
    },

    async generateQuestions(jobId) {
      try {
        const res = await fetchWithTimeout(`${API_BASE}/ai/generate-questions`, {
          method: 'POST',
          body: JSON.stringify({ jobId })
        });
        if (res.ok) {
          const data = await res.json();
          return data.questions;
        }
      } catch {
        // Fallback
      }
      return null;
    },

    async generateEmail(templateType, candidateId, jobId) {
      try {
        const res = await fetchWithTimeout(`${API_BASE}/ai/generate-email`, {
          method: 'POST',
          body: JSON.stringify({ templateType, candidateId, jobId })
        });
        if (res.ok) {
          return await res.json();
        }
      } catch {
        // Fallback
      }
      return null;
    },

    async sendEmail(to, subject, body, candidateId) {
      const res = await apiFetch('/ai/send-email', {
        method: 'POST',
        body: JSON.stringify({ to, subject, body, candidateId })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to send email.');
      }
      return data;
    },

    async screenCandidate(candidateId) {
      const res = await apiFetch('/ai/screen-candidate', {
        method: 'POST',
        body: JSON.stringify({ candidateId })
      });
      return readApiResponse(res, 'Failed to screen candidate resume.');
    },

    async extractResumeText(fileData) {
      const res = await apiFetch('/ai/extract-resume-text', {
        method: 'POST',
        body: JSON.stringify(fileData)
      });
      return readApiResponse(res, 'Failed to extract text from resume file.');
    }
  },

  // Applications (Candidate Portal)
  applications: {
    async getMy() {
      const res = await fetchWithTimeout(`${API_BASE}/applications/my`);
      const data = await readApiResponse(res, 'Unable to load your applications.');
      return data.applications || [];
    },

    async apply(jobId) {
      const res = await fetchWithTimeout(`${API_BASE}/applications/apply`, {
        method: 'POST',
        body: JSON.stringify({ jobId })
      });
      return readApiResponse(res, 'Unable to submit your application.');
    },

    async updateStatus(applicationId, status) {
      const res = await fetchWithTimeout(`${API_BASE}/applications/${encodeURIComponent(applicationId)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status })
      });
      return readApiResponse(res, 'Unable to update application status.');
    }
  },

  candidateProfile: {
    async get() {
      const res = await fetchWithTimeout(`${API_BASE}/candidate-profile`);
      return readApiResponse(res, 'Unable to load your profile.');
    },

    async update(profile) {
      const res = await fetchWithTimeout(`${API_BASE}/candidate-profile`, {
        method: 'PUT',
        body: JSON.stringify({ profile })
      });
      return readApiResponse(res, 'Unable to save your profile.');
    },

    async uploadResume(fileData) {
      const res = await fetchWithTimeout(`${API_BASE}/candidate-profile/resume`, {
        method: 'POST',
        body: JSON.stringify(fileData)
      });
      return readApiResponse(res, 'Unable to upload your resume.');
    }
  },

  // Analytics API
  analytics: {
    async get() {
      try {
        const res = await apiFetch('/analytics');
        if (res.ok) {
          return await res.json();
        }
      } catch {
        // Fallback
      }
      return null;
    }
  },

  // History API with localStorage fallback
  history: {
    async getAll() {
      try {
        const res = await fetchWithTimeout(`${API_BASE}/history`);
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.history)) {
            localStorage.setItem('smarthr_history', JSON.stringify(data.history));
            return data.history;
          }
        }
      } catch {
        // Backend offline, fallback to localStorage
      }
      try {
        const saved = localStorage.getItem('smarthr_history');
        const parsed = saved ? JSON.parse(saved) : [];
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    },

    async create(entry) {
      const localItem = {
        id: entry.id || `hist-${Date.now()}`,
        date: entry.date || new Date().toISOString().slice(0, 10),
        jobTitle: entry.jobTitle || 'Untitled',
        files: entry.files ?? 0,
        details: entry.details || ''
      };
      try {
        const res = await fetchWithTimeout(`${API_BASE}/history`, {
          method: 'POST',
          body: JSON.stringify(localItem)
        });
        if (res.ok) {
          const data = await res.json();
          const savedItem = data.item || localItem;
          const existing = JSON.parse(localStorage.getItem('smarthr_history') || '[]');
          const list = Array.isArray(existing) ? existing : [];
          localStorage.setItem('smarthr_history', JSON.stringify([savedItem, ...list]));
          return savedItem;
        }
      } catch {
        // Fallback to localStorage
      }
      try {
        const existing = JSON.parse(localStorage.getItem('smarthr_history') || '[]');
        const list = Array.isArray(existing) ? existing : [];
        localStorage.setItem('smarthr_history', JSON.stringify([localItem, ...list]));
      } catch {
        // Ignore storage error
      }
      return localItem;
    },

    async delete(id) {
      if (id) {
        try {
          await fetchWithTimeout(`${API_BASE}/history/${encodeURIComponent(id)}`, {
            method: 'DELETE'
          });
        } catch {
          // Local fallback
        }
      }
      return true;
    },

    async clear() {
      try {
        await fetchWithTimeout(`${API_BASE}/history`, { method: 'DELETE' });
      } catch {
        // Local fallback
      }
      localStorage.setItem('smarthr_history', JSON.stringify([]));
      return true;
    }
  }
};
