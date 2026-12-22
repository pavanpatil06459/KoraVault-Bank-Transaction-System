import { useEffect, useState } from 'react'
import {
  CalendarDays,
  Camera,
  LogOut,
  Mail,
  Phone,
  UserRound,
} from 'lucide-react'
import api from '../services/api.js'
import { useAuth } from '../context/auth-context.js'

function Profile() {
  const { user, updateUser, logout } = useAuth()
  const [profile, setProfile] = useState({
    name: user?.name || '',
    dateOfBirth: '',
    mobileNumber: user?.mobileNumber || '',
    profilePhoto: user?.profilePhoto || '',
  })
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const { data } = await api.get('/auth/profile')
        const profileUser = data.user
        setProfile({
          name: profileUser.name || '',
          dateOfBirth: profileUser.dateOfBirth
            ? profileUser.dateOfBirth.slice(0, 10)
            : '',
          mobileNumber: profileUser.mobileNumber || '',
          profilePhoto: profileUser.profilePhoto || '',
        })
        updateUser(profileUser)
      } catch (requestError) {
        setError(requestError.message)
      }
    }

    loadProfile()
  }, [updateUser])

  const saveProfile = async (event) => {
    event.preventDefault()
    setError('')
    setMessage('')
    setLoading(true)

    try {
      const { data } = await api.patch('/auth/profile', {
        name: profile.name,
        dateOfBirth: profile.dateOfBirth || null,
        mobileNumber: profile.mobileNumber,
      })

      updateUser(data.user)
      setMessage('Profile updated successfully.')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  const uploadPhoto = async (event) => {
    const file = event.target.files?.[0]

    if (!file) {
      return
    }

    setError('')
    setMessage('')
    setUploading(true)

    try {
      const formData = new FormData()
      formData.append('photo', file)

      const { data } = await api.post('/auth/profile/photo', formData)
      updateUser(data.user)
      setProfile((current) => ({
        ...current,
        profilePhoto: data.user.profilePhoto,
      }))
      setMessage('Profile photo updated successfully.')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setUploading(false)
      event.target.value = ''
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-bold text-white">Profile</h1>
      <p className="mt-2 text-sm text-blue-100/60">Manage your personal KoraVault details.</p>

      {error && <p className="mt-6 rounded-xl bg-rose-400/10 p-4 text-sm text-rose-300">{error}</p>}
      {message && <p className="mt-6 rounded-xl bg-cyan-300/10 p-4 text-sm text-cyan-200">{message}</p>}

      <section className="mt-8 rounded-3xl border border-white/10 bg-white/7 p-6 shadow-2xl backdrop-blur-xl">
        <div className="flex flex-wrap items-center gap-5">
          <div className="relative">
            {profile.profilePhoto ? (
              <img
                src={profile.profilePhoto}
                alt={profile.name}
                width="96"
                height="96"
                className="h-24 w-24 rounded-3xl object-cover"
              />
            ) : (
              <div className="grid h-24 w-24 place-items-center rounded-3xl border border-cyan-300/15 bg-cyan-300/10 text-cyan-200">
                <UserRound size={42} />
              </div>
            )}
            <label className="absolute -bottom-2 -right-2 cursor-pointer rounded-xl border border-white/15 bg-slate-950 p-2 text-cyan-200 shadow-xl">
              <Camera size={18} />
              <input
                type="file"
                accept="image/*"
                aria-label="Upload profile photo"
                onChange={uploadPhoto}
                disabled={uploading}
                className="hidden"
              />
            </label>
          </div>

          <div>
            <h2 className="text-xl font-semibold text-white">{profile.name}</h2>
            <p className="mt-1 text-sm text-blue-100/60">{user?.email}</p>
            <p className="mt-2 text-xs text-cyan-200">
              {uploading ? 'Uploading photo...' : 'Click the camera to change your photo'}
            </p>
          </div>
        </div>

        <form onSubmit={saveProfile} className="mt-8 space-y-5">
          <label className="block">
            <span className="mb-2 block text-sm text-blue-100/70">Full name</span>
            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4">
              <UserRound size={18} className="text-cyan-200" />
              <input
                required
                value={profile.name}
                onChange={(event) =>
                  setProfile({ ...profile, name: event.target.value })
                }
                className="w-full bg-transparent py-3 text-sm text-white outline-none"
              />
            </div>
          </label>

          <label className="block">
            <span className="mb-2 block text-sm text-blue-100/70">Mobile number</span>
            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4">
              <Phone size={18} className="text-cyan-200" />
              <input
                required
                type="tel"
                value={profile.mobileNumber}
                onChange={(event) =>
                  setProfile({ ...profile, mobileNumber: event.target.value })
                }
                placeholder="+919876543210"
                className="w-full bg-transparent py-3 text-sm text-white outline-none"
              />
            </div>
          </label>

          <label className="block">
            <span className="mb-2 block text-sm text-blue-100/70">Date of birth</span>
            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4">
              <CalendarDays size={18} className="text-cyan-200" />
              <input
                type="date"
                value={profile.dateOfBirth}
                onChange={(event) =>
                  setProfile({ ...profile, dateOfBirth: event.target.value })
                }
                max={new Date().toISOString().slice(0, 10)}
                className="w-full bg-transparent py-3 text-sm text-white outline-none"
              />
            </div>
          </label>

          <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-blue-100/75">
            <Mail size={18} className="text-cyan-200" />
            {user?.email}
          </div>

          <button
            disabled={loading}
            className="rounded-xl bg-linear-to-r from-cyan-300 to-blue-500 px-5 py-3 text-sm font-semibold text-slate-950 disabled:opacity-60"
          >
            {loading ? 'Saving...' : 'Save profile'}
          </button>
        </form>

        <button
          onClick={logout}
          className="mt-8 flex items-center gap-2 rounded-xl border border-rose-400/30 px-5 py-3 text-sm text-rose-300"
        >
          <LogOut size={18} />
          Logout
        </button>
      </section>
    </div>
  )
}

export default Profile
