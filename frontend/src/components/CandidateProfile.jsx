import React, { useEffect, useState } from 'react';
import { authService } from '../utils/authService';
import { api } from '../utils/api';

const EMPTY_PROFILE = {
  name: '',
  phone: '',
  location: '',
  photoData: '',
  education: [],
  skills: [],
  experience: []
};

function formatEntries(entries, fields) {
  return (entries || []).map(entry => fields.map(field => entry[field] || '').join(' | ')).join('\n');
}

function parseEntries(value, fields) {
  return value.split(/\r?\n/).map(line => {
    const values = line.split('|').map(part => part.trim());
    return Object.fromEntries(fields.map((field, index) => [field, values[index] || '']));
  }).filter(entry => Object.values(entry).some(Boolean));
}

function readFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Unable to read the selected file.'));
    reader.readAsDataURL(file);
  });
}

export default function CandidateProfile() {
  const user = authService.getCurrentUser();
  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const [educationText, setEducationText] = useState('');
  const [experienceText, setExperienceText] = useState('');
  const [skillsText, setSkillsText] = useState('');
  const [resume, setResume] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;
    api.candidateProfile.get()
      .then(data => {
        if (!active) return;
        const savedProfile = { ...EMPTY_PROFILE, ...(data.profile || {}) };
        if (!savedProfile.name && user?.name) {
          savedProfile.name = user.name;
        }
        setProfile(savedProfile);
        setEducationText(formatEntries(savedProfile.education, ['school', 'degree', 'year']));
        setExperienceText(formatEntries(savedProfile.experience, ['company', 'title', 'period', 'details']));
        setSkillsText(savedProfile.skills.join(', '));
        setResume(data.resume);
      })
      .catch(loadError => {
        if (active) setError(loadError.message || 'Unable to load your profile.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, []);

  const updateField = (event) => {
    const { name, value } = event.target;
    setProfile(previous => ({ ...previous, [name]: value }));
  };

  const handlePhotoChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setError('');
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 1536 * 1024) {
      setError('Choose a PNG, JPEG, or WebP photo smaller than 1.5 MB.');
      event.target.value = '';
      return;
    }
    try {
      const photoData = await readFile(file);
      setProfile(previous => ({ ...previous, photoData }));
      setMessage('');
    } catch (readError) {
      setError(readError.message);
    }
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    setSaving(true);
    try {
      const updatedProfile = {
        ...profile,
        skills: skillsText.split(',').map(skill => skill.trim()).filter(Boolean),
        education: parseEntries(educationText, ['school', 'degree', 'year']),
        experience: parseEntries(experienceText, ['company', 'title', 'period', 'details'])
      };
      const data = await api.candidateProfile.update(updatedProfile);
      setProfile({ ...EMPTY_PROFILE, ...data.profile });
      if (data.user) authService.updateCurrentUser(data.user);
      setMessage('Profile saved.');
    } catch (saveError) {
      setError(saveError.message || 'Unable to save your profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleResumeChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setError('');
    setMessage('');
    if (file.size > 5 * 1024 * 1024) {
      setError('Resume files must be smaller than 5 MB.');
      event.target.value = '';
      return;
    }
    setUploading(true);
    try {
      const data = await readFile(file);
      const result = await api.candidateProfile.uploadResume({
        name: file.name,
        type: file.type,
        data
      });
      setResume(result.resume);
      setMessage('Resume uploaded.');
    } catch (uploadError) {
      setError(uploadError.message || 'Unable to upload your resume.');
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  if (loading) return <div className="candidate-panel">Loading your profile...</div>;

  return (
    <section className="candidate-panel">
      <div className="candidate-panel-heading">
        <div>
          <h1>My Profile</h1>
          <p>Keep your information current for recruiter reviews.</p>
        </div>
      </div>

      {error && <div className="auth-alert error" role="alert">{error}</div>}
      {message && <div className="auth-alert success" role="status">{message}</div>}

      <form className="candidate-profile-form" onSubmit={handleSave}>
        <div className="candidate-photo-field">
          {profile.photoData
            ? <img src={profile.photoData} alt={`${profile.name || user?.name || 'Candidate'} profile`} />
            : <span>{profile.name?.charAt(0) || user?.name?.charAt(0) || 'C'}</span>}
          <label className="candidate-file-button">
            Profile Photo
            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handlePhotoChange} />
          </label>
        </div>

        <div className="candidate-profile-grid">
          <label className="auth-field">
            <span className="auth-label">Full Name</span>
            <input className="auth-input-pill" name="name" value={profile.name} onChange={updateField} required />
          </label>
          <label className="auth-field">
            <span className="auth-label">Email</span>
            <input className="auth-input-pill" value={user?.email || ''} readOnly />
          </label>
          <label className="auth-field">
            <span className="auth-label">Phone</span>
            <input className="auth-input-pill" name="phone" value={profile.phone} onChange={updateField} />
          </label>
          <label className="auth-field">
            <span className="auth-label">Location</span>
            <input className="auth-input-pill" name="location" value={profile.location} onChange={updateField} />
          </label>
        </div>

        <label className="auth-field">
          <span className="auth-label">Education</span>
          <textarea
            className="candidate-textarea"
            value={educationText}
            onChange={event => setEducationText(event.target.value)}
            placeholder="One entry per line: School | Degree | Year"
          />
        </label>

        <label className="auth-field">
          <span className="auth-label">Skills</span>
          <input
            className="auth-input-pill"
            value={skillsText}
            onChange={event => setSkillsText(event.target.value)}
            placeholder="React, Node.js, SQL"
          />
        </label>

        <label className="auth-field">
          <span className="auth-label">Work Experience</span>
          <textarea
            className="candidate-textarea"
            value={experienceText}
            onChange={event => setExperienceText(event.target.value)}
            placeholder="One entry per line: Company | Title | Period | Details"
          />
        </label>

        <div className="candidate-resume-row">
          <div>
            <strong>Resume</strong>
            <p>{resume?.name || 'No resume uploaded yet.'}</p>
          </div>
          <label className="candidate-file-button">
            {uploading ? 'Uploading...' : 'Upload Resume'}
            <input
              type="file"
              accept=".pdf,.doc,.docx,.txt"
              disabled={uploading}
              onChange={handleResumeChange}
            />
          </label>
        </div>

        <button className="auth-btn-blue-pill" type="submit" disabled={saving}>
          {saving ? 'Saving...' : 'Save Profile'}
        </button>
      </form>
    </section>
  );
}
