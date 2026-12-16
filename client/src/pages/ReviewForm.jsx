import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '../api'

// Routed at /reviews/new (write) and /reviews/:id (edit), both behind <ProtectedRoute>.

const defaults = { courseCode: '', rating: 5, comment: '' }

export default function ReviewForm() {
  const nav = useNavigate()
  const { id } = useParams()
  const [form, setForm] = useState(defaults)
  const [error, setError] = useState('')

  // Edit mode: load the review and fill the form.
  useEffect(() => {
    setError('')
    setForm(defaults)
    if (!id) return

    // Ignore a response that arrives after the user has moved to another review
    let ignore = false
    async function load() {
      try {
        const res = await api.get('/reviews/' + id)
        if (ignore) return
        const { courseCode, rating, comment } = res.data.review
        // comment is optional, and an undefined value would make the textarea uncontrolled
        setForm({ courseCode, rating, comment: comment || '' })
      } catch (err) {
        if (!ignore) setError(err?.response?.data?.message || 'Could not load review')
      }
    }
    load()
    return () => { ignore = true }
  }, [id])

  // Each input's name matches a key in `form`, so one handler covers all of them.
  function onChange(e) {
    const { name, value } = e.target
    // a select's value is always a string, but rating is stored as a number
    setForm(prev => ({ ...prev, [name]: name === 'rating' ? Number(value) : value }))
  }

  // reviewedBy is never sent: the server takes it from the token.
  async function onSubmit(e) {
    e.preventDefault()
    setError('')
    try {
      if (id) await api.patch('/reviews/' + id, form)
      else await api.post('/reviews', form)
      nav('/reviews')
    } catch (err) {
      setError(err?.response?.data?.message || 'Save failed')
    }
  }

  async function onDelete() {
    if (!window.confirm('Delete this review?')) return
    setError('')
    try {
      await api.delete('/reviews/' + id)
      nav('/reviews')
    } catch (err) {
      setError(err?.response?.data?.message || 'Delete failed')
    }
  }

  return (
    <div className="max-w-lg mx-auto card">
      <h1 className="text-xl font-semibold mb-4">{id ? 'Edit' : 'Write'} Review</h1>
      <form onSubmit={onSubmit} className="space-y-3">
        <input
          className="input"
          name="courseCode"
          aria-label="Course code"
          placeholder="Course code (e.g. CS101)"
          value={form.courseCode}
          onChange={onChange}
        />
        <select className="input" name="rating" aria-label="Rating" value={form.rating} onChange={onChange}>
          {[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n} / 5</option>)}
        </select>
        <textarea
          className="input"
          name="comment"
          aria-label="Comment"
          placeholder="Comment (optional)"
          value={form.comment}
          onChange={onChange}
        />
        {error && <div className="text-red-600 text-sm">{error}</div>}
        <div className="flex gap-2">
          <button className="btn" type="submit">Save</button>
          {/* type="button" stops the click from submitting the form */}
          {id && <button className="btn" type="button" onClick={onDelete}>Delete</button>}
        </div>
      </form>
    </div>
  )
}
